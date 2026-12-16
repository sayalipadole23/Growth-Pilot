import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const persistentUploadsDir = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(persistentUploadsDir)) {
  fs.mkdirSync(persistentUploadsDir, { recursive: true });
}

export function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });
}

export async function storeUploadedFile(file, folderPath = 'workspace-ai') {
  if (!file) throw new Error('No file provided');

  if (isCloudinaryConfigured()) {
    configureCloudinary();
    try {
      const result = await cloudinary.uploader.upload(file.path, {
        folder: folderPath,
        resource_type: 'auto',
        use_filename: true,
      });
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      return {
        url: result.secure_url,
        publicId: result.public_id,
        storageProvider: 'cloudinary',
      };
    } catch (err) {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      throw new Error(`Cloudinary upload failed: ${err.message}`);
    }
  }

  // Persistent local disk storage fallback when Cloudinary keys are not yet configured
  const ext = path.extname(file.originalname || '');
  const storedName = `${uuidv4()}${ext}`;
  const destPath = path.join(persistentUploadsDir, storedName);
  fs.renameSync(file.path, destPath);

  return {
    url: `/uploads/${storedName}`,
    publicId: storedName,
    storageProvider: 'local',
  };
}

export async function removeStoredFile(fileDoc) {
  if (!fileDoc) return;
  if (fileDoc.storageProvider === 'cloudinary' && fileDoc.publicId && isCloudinaryConfigured()) {
    configureCloudinary();
    try {
      const resourceType = fileDoc.mimeType?.startsWith('video/')
        ? 'video'
        : fileDoc.mimeType?.startsWith('image/')
        ? 'image'
        : 'raw';
      await cloudinary.uploader.destroy(fileDoc.publicId, { resource_type: resourceType });
    } catch (err) {
      console.error('Cloudinary delete warning:', err.message);
    }
    return;
  }

  if (fileDoc.storageProvider === 'local' && fileDoc.publicId) {
    const filePath = path.join(persistentUploadsDir, fileDoc.publicId);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  }
}
