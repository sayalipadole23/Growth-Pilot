import React from 'react';
import { Download } from 'lucide-react';

export default function FilePreviewModal({ file, onClose }) {
  if (!file) return null;

  const mime = String(file.mimeType || '').toLowerCase();
  const ext = String(file.extension || '').toLowerCase();
  const isImage = mime.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'].includes(ext);
  const isVideo = mime.startsWith('video/') || ['mp4', 'mov', 'webm', 'avi'].includes(ext);
  const isAudio = mime.startsWith('audio/') || ['mp3', 'wav', 'm4a', 'aac', 'ogg', 'flac'].includes(ext);
  const isPdf = mime.includes('pdf') || ext === 'pdf';
  const downloadUrl = `/api/repository/files/${file._id}/download`;

  return (
    <div className="modal d-block" tabIndex="-1" style={{ background: 'rgba(11,20,55,0.65)', zIndex: 1090 }}>
      <div className="modal-dialog modal-xl modal-dialog-centered">
        <div className="modal-content rounded-4 border-0 shadow-lg overflow-hidden">
          <div className="modal-header">
            <div>
              <h6 className="modal-title fw-bold mb-0">{file.originalName}</h6>
              <small className="text-muted">
                Uploaded by {file.uploadedBy?.name || 'User'} · {(file.size / 1024).toFixed(1)} KB
              </small>
            </div>
            <div className="d-flex align-items-center gap-2">
              <a href={downloadUrl} className="btn btn-sm btn-gp-primary">
                <Download size={14} className="me-1" /> Download
              </a>
              <button type="button" className="btn-close" onClick={onClose} />
            </div>
          </div>
          <div className="modal-body text-center p-3" style={{ minHeight: 360 }}>
            {isImage && (
              <img src={file.url} alt={file.originalName} className="img-fluid rounded-3" style={{ maxHeight: 540 }} />
            )}
            {isVideo && (
              <video src={file.url} controls className="w-100 rounded-3" style={{ maxHeight: 540 }} />
            )}
            {isAudio && (
              <div className="py-5">
                <audio src={file.url} controls className="w-100" style={{ maxWidth: 480 }} />
              </div>
            )}
            {isPdf && (
              <iframe title={file.originalName} src={file.url} className="w-100 rounded-3 border" style={{ height: 540 }} />
            )}
            {!isImage && !isVideo && !isAudio && !isPdf && (
              <div className="py-5">
                <p className="fw-semibold mb-2">Direct browser preview is not supported for .{ext || 'file'} files.</p>
                <p className="small text-muted mb-3">Use the Download button to open this file locally.</p>
                <a href={downloadUrl} className="btn btn-gp-primary btn-sm">
                  <Download size={14} className="me-1" /> Download {file.originalName}
                </a>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
