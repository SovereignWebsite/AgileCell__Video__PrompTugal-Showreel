#!/usr/bin/env python3
# python3 tools/sgsend-upload.py <file> <~/.sg-send/transfers/<name>.json>   (needs SG_SEND_ACCESS_TOKEN; writes the link only to the 0600 file)
# Upload one file to SG/Send as an encrypted transfer (sgit.ai/api/transfers.md): SGMETA envelope, AES-256-GCM,
# create -> presigned multipart -> complete. The key and link go only to a 0600 file; nothing secret is printed.
import os, sys, json, time, struct, base64, hashlib, requests
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
src, out = sys.argv[1], sys.argv[2]
H = 'https://send.sgraph.ai'; T = {'x-sgraph-access-token': os.environ['SG_SEND_ACCESS_TOKEN']}
data = open(src, 'rb').read(); meta = json.dumps({'filename': os.path.basename(src)}).encode()
plain = b'SGMETA\0' + struct.pack('>I', len(meta)) + meta + data
key, iv = os.urandom(32), os.urandom(12)
blob = iv + AESGCM(key).encrypt(iv, plain, None)
r = requests.post(H + '/api/transfers/create', headers=T, json={'file_size_bytes': len(data), 'content_type_hint': 'application/octet-stream',
    'max_downloads': 0, 'expires_at': int((time.time() + 14 * 86400) * 1000)}); r.raise_for_status(); tid = r.json()['transfer_id']
print('created', tid)
P = 10 * 1024 * 1024; n = -(-len(blob) // P)
r = requests.post(H + '/api/presigned/initiate', headers=T, json={'transfer_id': tid, 'num_parts': n, 'file_size_bytes': len(blob)}); r.raise_for_status(); ini = r.json()
print('initiate keys', sorted(ini.keys()))
urls = ini.get('part_urls') or ini.get('urls') or ini.get('parts')
parts = []
for i in range(n):
    u = urls[i]; url = u['upload_url'] if isinstance(u, dict) and 'upload_url' in u else (u.get('url') if isinstance(u, dict) else u)
    pn = u.get('part_number', i + 1) if isinstance(u, dict) else i + 1
    rr = requests.put(url, data=blob[i * P:(i + 1) * P]); rr.raise_for_status()
    parts.append({'part_number': pn, 'etag': rr.headers['ETag']}); print('part', pn, 'ok')
r = requests.post(H + '/api/presigned/complete', headers=T, json={'transfer_id': tid, 'upload_id': ini.get('upload_id', ''), 'parts': parts}); print('presigned complete', r.status_code, r.text[:200])
r = requests.post(H + f'/api/transfers/complete/{tid}', headers=T); print('transfer complete', r.status_code, str(sorted(r.json().keys())) if r.ok else r.text[:200])
k = base64.urlsafe_b64encode(key).rstrip(b'=').decode()
os.umask(0o077); json.dump({'transfer_id': tid, 'link': f'https://send.sgraph.ai/en-gb/download/#{tid}/{k}', 'key_b64url': k,
    'sha256_plain': hashlib.sha256(data).hexdigest(), 'size': len(data), 'expires_days': 14}, open(out, 'w'))
print('saved to', out)
