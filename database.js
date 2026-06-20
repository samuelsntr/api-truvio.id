import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import path from 'path';
import fs from 'fs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const dbPath = path.join(__dirname, 'database.sqlite');
const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to the SQLite database.');
    db.run(`
      CREATE TABLE IF NOT EXISTS articles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        content TEXT NOT NULL,
        description TEXT NOT NULL,
        category TEXT NOT NULL,
        featured_image TEXT NOT NULL,
        published INTEGER DEFAULT 0,
        seo_title TEXT,
        seo_description TEXT,
        author TEXT DEFAULT 'Admin Truvio',
        reading_time INTEGER DEFAULT 3,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `, (tableErr) => {
      if (tableErr) {
        console.error('Error creating articles table:', tableErr.message);
      } else {
        console.log('Articles table initialized.');
        
        // Seed default article if database is empty
        db.get('SELECT COUNT(*) as count FROM articles', [], (countErr, row) => {
          if (!countErr && row.count === 0) {
            const seedQuery = `
              INSERT INTO articles (title, slug, content, description, category, featured_image, published, seo_title, seo_description, author, reading_time)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `;
            db.run(seedQuery, [
              'Panduan Lengkap Pendirian PT Baru Tahun 2026',
              'panduan-lengkap-pendirian-pt-baru-2026',
              '<p>Mendirikan Perseroan Terbatas (PT) di tahun 2026 kini menjadi lebih mudah dengan adanya sistem Online Single Submission (OSS) yang terintegrasi. Bagi Anda para pelaku usaha, memiliki badan hukum resmi berbentuk PT memberikan berbagai keuntungan hukum dan finansial.</p><h2>Langkah-Langkah Utama Pendirian PT</h2><p>Berikut adalah langkah-langkah yang perlu Anda tempuh:</p><ol><li><strong>Pengajuan Nama PT:</strong> Pastikan nama PT terdiri dari 3 suku kata berbahasa Indonesia dan belum digunakan oleh pihak lain.</li><li><strong>Pembuatan Akta Pendirian:</strong> Dibuat di hadapan Notaris yang memuat Anggaran Dasar perusahaan.</li><li><strong>Pengesahan SK Kemenkumham:</strong> Dokumen diajukan untuk mendapatkan pengesahan resmi dari negara.</li><li><strong>Pengurusan NIB (Nomor Induk Berusaha):</strong> Diperoleh secara online melalui portal OSS RBA.</li></ol><blockquote>Penting untuk memastikan anggaran dasar Anda disesuaikan dengan Klasifikasi Baku Lapangan Usaha Indonesia (KBLI) 2020 terbaru untuk menghindari kendala perizinan sektoral.</blockquote>',
              'Pelajari langkah, syarat dokumen terbaru, dan tips agar pendirian PT Anda berjalan lancar sesuai regulasi OSS terbaru.',
              'Legalitas Usaha',
              '/blog1.png',
              1,
              'Panduan Lengkap Pendirian PT Baru Tahun 2026 - Truvio.id',
              'Ingin mendirikan PT di tahun 2026? Simak syarat lengkap, prosedur terbaru, dan pengurusan izin usaha OSS secara lengkap dan mudah.',
              'Admin Truvio',
              5
            ]);
            db.run(seedQuery, [
              'Pentingnya Pendaftaran Merek Dagang untuk Perlindungan UMKM',
              'pentingnya-pendaftaran-merek-dagang-perlindungan-umkm',
              '<p>Banyak pelaku UMKM yang meremehkan pendaftaran merek dagang hingga akhirnya mendapati merek mereka ditiru atau bahkan digugat oleh pihak lain. Merek dagang bukan sekadar logo, melainkan identitas reputasi bisnis Anda.</p><h2>Kenapa Harus Mendaftarkan Merek Secepatnya?</h2><ul><li><strong>Hak Eksklusif:</strong> Anda adalah satu-satunya entitas yang berhak menggunakan merek tersebut secara hukum.</li><li><strong>Aset Berharga:</strong> Merek terdaftar dapat dinilai secara finansial dan diwariskan atau dilisensikan.</li><li><strong>Perlindungan Hukum:</strong> Mencegah kompetitor meniru identitas visual atau nama produk Anda.</li></ul>',
              'Jangan tunggu ditiru! Ini alasan mengapa mendaftarkan Hak Kekayaan Intelektual (HAKI) harus menjadi prioritas bisnis Anda.',
              'Kekayaan Intelektual',
              '/blog2.png',
              1,
              'Pentingnya Pendaftaran Merek Dagang UMKM - Truvio.id',
              'Ketahui mengapa pendaftaran merek dagang (HAKI) sangat krusial bagi UMKM untuk melindungi identitas brand dari plagiarisme.',
              'Legal Team',
              4
            ]);
            db.run(seedQuery, [
              'Mengenal Perbedaan PBG dan SLF untuk Izin Operasional Gedung',
              'perbedaan-pbg-dan-slf-izin-operasional-gedung',
              '<p>Bagi pemilik gedung perkantoran, ruko, atau fasilitas industri, Persetujuan Bangunan Gedung (PBG) dan Sertifikat Laik Fungsi (SLF) adalah dua dokumen wajib yang menjamin kelayakan operasional.</p><h2>Perbedaan Utama PBG dan SLF</h2><p>Meskipun tampak serupa, keduanya memiliki peran yang berbeda di tahap konstruksi:</p><ul><li><strong>PBG (Persetujuan Bangunan Gedung):</strong> Izin yang diberikan untuk membangun baru, mengubah, memperluas, mengurangi, dan/atau merawat bangunan gedung sesuai standar teknis. Ini menggantikan sistem IMB lama.</li><li><strong>SLF (Sertifikat Laik Fungsi):</strong> Sertifikat yang diterbitkan oleh pemerintah daerah setelah bangunan selesai dibangun dan dinyatakan laik secara fungsi berdasarkan hasil pemeriksaan teknis lapangan.</li></ul>',
              'Pahami fungsi Persetujuan Bangunan Gedung (PBG) dan Sertifikat Laik Fungsi (SLF) agar bangunan usaha Anda aman dan legal.',
              'Perizinan Bangunan',
              '/blog3.png',
              1,
              'Mengenal Perbedaan PBG dan SLF Gedung - Truvio.id',
              'Pelajari perbedaan mendasar Persetujuan Bangunan Gedung (PBG) dan Sertifikat Laik Fungsi (SLF) untuk kepatuhan hukum operasional gedung.',
              'Compliance Lead',
              4
            ]);
            console.log('Database seeded with default blog posts.');
          }
        });
      }
    });
  }
});

export default db;
