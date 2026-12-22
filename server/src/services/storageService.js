import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { v2 as cloudinary } from 'cloudinary';
import { v4 as uuidv4 } from 'uuid';

const uploadsDir = process.env.VERCEL
  ? path.join(os.tmpdir(), 'growthpilot-uploads')
  : path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

export async function saveUploadedFile(file) {
  if (!file) throw new Error('No file provided');

  if (isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    const result = await cloudinary.uploader.upload(file.path, {
      folder: 'growthpilot',
      resource_type: 'auto',
    });
    if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    return {
      storageProvider: 'cloudinary',
      storedName: result.public_id,
      url: result.secure_url,
      publicId: result.public_id,
    };
  }

  const ext = path.extname(file.originalname).toLowerCase();
  const storedName = `${uuidv4()}${ext}`;
  const destPath = path.join(uploadsDir, storedName);
  fs.renameSync(file.path, destPath);

  return {
    storageProvider: 'local',
    storedName,
    url: `/uploads/${storedName}`,
    publicId: '',
  };
}

export async function deleteStoredFile(fileDoc) {
  if (!fileDoc) return;
  if (fileDoc.storageProvider === 'cloudinary' && fileDoc.publicId && isCloudinaryConfigured()) {
    cloudinary.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    await cloudinary.uploader.destroy(fileDoc.publicId, { resource_type: 'auto' }).catch(() => {});
    return;
  }
  if (fileDoc.storedName) {
    const filePath = path.join(uploadsDir, path.basename(fileDoc.storedName));
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}

export function getLocalFilePath(storedName) {
  return path.join(uploadsDir, path.basename(storedName));
}
