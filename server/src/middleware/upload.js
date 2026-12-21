import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { v4 as uuidv4 } from 'uuid';

const tmpDir = path.resolve(process.cwd(), 'tmp_uploads');
fs.mkdirSync(tmpDir, { recursive: true });

export const ALLOWED_EXTENSIONS = new Set([
  '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx', '.csv', '.txt', '.md',
  '.png', '.jpg', '.jpeg', '.webp', '.gif', '.svg',
  '.mp4', '.mov', '.webm', '.avi',
  '.mp3', '.wav', '.m4a', '.aac', '.ogg', '.flac',
  '.zip', '.json', '.js', '.jsx', '.ts', '.tsx', '.html', '.css',
]);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, tmpDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuidv4()}${ext}`);
  },
});

export const uploadMiddleware = multer({
  storage,
  limits: {
    fileSize: Number(process.env.MAX_FILE_SIZE_MB || 30) * 1024 * 1024,
    files: 10,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      const err = new Error(`Unsupported file type "${ext}". Allowed formats: PDF, DOCX, XLSX, Images, Videos, ZIP, Text/Code.`);
      err.status = 400;
      return cb(err);
    }
    cb(null, true);
  },
});
