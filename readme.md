# tsup (recommended)
npm i -D tsup
# how to run for production
npx tsup ./index.ts --format cjs --sourcemap --minify --clean --no-dts
node dist/index.js

# how to use it 
in front end client
```
async function uploadFiles() {
  const formData = new FormData();

  // Attach one or multiple files
  formData.append("file", fileInput.files[0]); // browser input example

  // Optional metadata
  formData.append("uploader_type", "user");
  formData.append("uploader_id", "123");
  formData.append("save_in_db", "true"); // or "false" to skip DB

  const bucket = "avatars"; // must match your BUCKETS config

  const res = await axios.post(
    `http://localhost:3000/uploads/${bucket}`,
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
        Authorization: `Bearer YOUR_TOKEN`, // if protected
      },
    }
  );

  console.log("Upload result:", res.data);
}
```
note that `buckets` option as written in `config/buckets.ts` you can add and delete

# Port
- need to allow port 3000 in the firewall
- careful if u use ufw, remember to allow port 22 ssh, otherwise the server won't be accessible


# how to run it forever even if server rebooted
pm2 start --name file-upload-fastify "node dist/index.js"

# add domain name

- install nginx
  `sudo apt install nginx`

- install ssl generator
  `sudo apt install certbot python3-certbot-nginx -y`

### domain name for the server 
- create domain name file 
  `sudo nano /etc/nginx/sites-available/api.example.com`

- paste the following
- 
```nginx
server {
  listen 80;
  server_name api.example.com;
  return 301 https://$host$request_uri;
}

server {
  listen 443 ssl http2;
  server_name api.example.com;

  client_max_body_size 100M;                 # 👈 allow larger uploads
  proxy_request_buffering off;              # 👈 stream to Node (avoid tmp files & memory spikes)

  # (optional) basic hardening
  add_header X-Content-Type-Options nosniff;
  add_header Referrer-Policy no-referrer-when-downgrade;

  # Proxy to Fastify
  location / {
    proxy_set_header Host              $host;
    proxy_set_header X-Real-IP         $remote_addr;
    proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    proxy_read_timeout 300s;
    proxy_connect_timeout 60s;

    proxy_pass http://127.0.0.1:3000;
  }
}
```
- then run this 
  - `sudo ln -s /etc/nginx/sites-available/api.example.com /etc/nginx/sites-enabled/api.example.com`
  - `sudo certbot --nginx -d api.example.com`
  - `sudo nginx -t && sudo systemctl reload nginx`



### domain name for media files 
- create domain name file 
  `sudo nano /etc/nginx/sites-available/media.example.com`

- paste the following
- 
```nginx
server {
  listen 80;
  server_name media.example.com;
  return 301 https://$host$request_uri;
}

server {
  listen 443 ssl http2;
  server_name media.example.com;

  # Serve static files from disk
  # Note: this is the *parent* of your bucket roots
  root /var/www/media;
  index index.html;

  # Allow CORS if you’ll load images from web/app domains
  add_header Access-Control-Allow-Origin *;
  add_header Access-Control-Allow-Methods "GET, HEAD, OPTIONS";
  add_header Access-Control-Allow-Headers "*";

  # Strong caching for static assets (tweak as needed)
  location ~* \.(?:jpg|jpeg|png|gif|webp|avif|svg|ico|mp4|mp3)$ {
    expires 30d;
    add_header Cache-Control "public, max-age=2592000, immutable";
    try_files $uri =404;
  }

  # CORS headers
  location / {
    if ($request_method = OPTIONS) {
      add_header Access-Control-Allow-Origin *;
      add_header Access-Control-Allow-Methods "GET, HEAD, OPTIONS";
      add_header Access-Control-Allow-Headers "*";
      add_header Content-Length 0;
      add_header Content-Type text/plain;
      return 204;
    }
  
    autoindex off;
    add_header Accept-Ranges bytes;
    try_files $uri =404;
  }
}
```
- then run this 
  - `sudo ln -s /etc/nginx/sites-available/media.example.com /etc/nginx/sites-enabled/media.example.com`
  - `sudo certbot --nginx -d media.example.com`
  - `sudo nginx -t && sudo systemctl reload nginx`



# cluster run with pm2 (optional for large scale)
Use PM2 in cluster mode to use all CPU cores and auto-restart on crash.
```
module.exports = {
  apps: [{
    name: "file-upload",
    script: "dist/index.js",   // 👈 match your build output
    instances: "max",
    exec_mode: "cluster",
    node_args: "--enable-source-maps",
    watch: false,
    env: { NODE_ENV: "production" }
  }]
}
```
pm2 start ecosystem.config.js
pm2 save
pm2 startup   # generate system startup script
```