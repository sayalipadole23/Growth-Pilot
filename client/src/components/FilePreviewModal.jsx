import React from 'react';
import { X, Download, FileText, ExternalLink } from 'lucide-react';

export function formatBytes(bytes = 0) {
  if (!bytes) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

export default function FilePreviewModal({ file, onClose }) {
  if (!file) return null;

  const url = file.url || file.fileUrl;
  const mime = file.mimeType || file.fileType || '';
  const name = file.originalName || file.fileName || file.name || 'File';

  const isImage = mime.startsWith('image/') || /\.(png|jpe?g|gif|webp|svg)$/i.test(name);
  const isVideo = mime.startsWith('video/') || /\.(mp4|mov|webm|avi|mkv)$/i.test(name);
  const isPdf = mime === 'application/pdf' || /\.pdf$/i.test(name);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden animate-fade-in">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-slate-900 truncate">{name}</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {mime || 'File'} {file.size ? `• ${formatBytes(file.size)}` : ''}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={url}
              download={name}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg transition"
            >
              <Download className="w-4 h-4" />
              Download
            </a>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition"
            >
              <ExternalLink className="w-4 h-4" />
              Open
            </a>
            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-slate-50 p-6 flex items-center justify-center min-h-[360px]">
          {isImage && (
            <img
              src={url}
              alt={name}
              className="max-h-[70vh] max-w-full rounded-xl shadow-sm object-contain"
            />
          )}
          {isVideo && (
            <video
              src={url}
              controls
              className="max-h-[70vh] w-full max-w-3xl rounded-xl shadow-sm bg-black"
            />
          )}
          {isPdf && (
            <iframe
              src={url}
              title={name}
              className="w-full h-[70vh] rounded-xl border border-slate-200 bg-white"
            />
          )}
          {!isImage && !isVideo && !isPdf && (
            <div className="text-center py-10">
              <div className="w-16 h-16 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8" />
              </div>
              <p className="text-sm font-medium text-slate-900">
                Preview not available for this file format
              </p>
              <p className="text-xs text-slate-500 mt-1 mb-5">
                You can download or open the file directly in a new tab.
              </p>
              <a
                href={url}
                download={name}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition"
              >
                <Download className="w-4 h-4" />
                Download File
              </a>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
