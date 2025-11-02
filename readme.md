# tsup (recommended)
npm i -D tsup
### to build the project
npx tsup ./index.ts --format cjs --sourcemap --minify --clean --no-dts
node dist/index.js

pm2 start --name octa-upload-fastify "node dist/index.js"



### cluster
Use PM2 in cluster mode to use all CPU cores and auto-restart on crash.
```
module.exports = {
  apps: [{
    name: "octa-upload",
    script: "dist/server.js",
    instances: "max",          // or a number (e.g., 2–4 if I/O bound)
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