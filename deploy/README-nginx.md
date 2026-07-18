# Nginx deployment

This project is a static web app at runtime. The Node `server.mjs` file is only a small static file server for local/simple hosting, so the VPS can serve the app directly with Nginx.

## 1. Prepare the app on the VPS

```sh
cd /var/www/kosci-sacoola
npm ci
npm run build
```

The deployed directory must contain at least:

- `public/`
- `dist/`
- `package.json`

## 2. Install the Nginx site

Copy `deploy/nginx-kosci-sacoola.conf` to:

```sh
/etc/nginx/sites-available/kosci-sacoola
```

Edit these values:

- `server_name example.com www.example.com;`
- `root /var/www/kosci-sacoola;`

Enable the site:

```sh
sudo ln -s /etc/nginx/sites-available/kosci-sacoola /etc/nginx/sites-enabled/kosci-sacoola
sudo nginx -t
sudo systemctl reload nginx
```

## 3. HTTPS

After DNS points to the VPS, enable HTTPS with Certbot:

```sh
sudo certbot --nginx -d example.com -d www.example.com
```

## Alternative: Node behind Nginx

If you prefer running `server.mjs`, start it with `PORT=5173 node server.mjs` and use Nginx as a reverse proxy to `http://127.0.0.1:5173`. For this app, direct static serving is simpler.
