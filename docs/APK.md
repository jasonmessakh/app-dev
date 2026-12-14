# Membuat APK (Android) dari PWA

Aplikasi user adalah PWA. APK dibuat dengan Trusted Web Activity (Bubblewrap), jadi kodenya tetap satu.
Setiap deploy ke VPS otomatis memperbarui isi aplikasi di HP pengguna.

1. Pastikan situs sudah online via HTTPS (Coolify) dan `https://DOMAIN/manifest.webmanifest` bisa dibuka.
2. Siapkan ikon PNG 192x192 dan 512x512 dari logo resmi Eunike, simpan di `public/icons/`, lalu tambahkan ke manifest.
3. Di laptop (perlu Node.js & JDK 17):
   ```
   npm i -g @bubblewrap/cli
   bubblewrap init --manifest https://DOMAIN/manifest.webmanifest
   bubblewrap build
   ```
4. Hasilnya `app-release-signed.apk` (untuk dibagikan langsung) dan `.aab` (untuk Play Store).
5. Salin isi `assetlinks.json` yang dibuat Bubblewrap ke `public/.well-known/assetlinks.json`,
   lalu deploy. Ini menghilangkan bilah alamat browser di dalam aplikasi.
6. Simpan file keystore dengan aman: tanpa file itu, aplikasi tidak bisa diperbarui di Play Store.
