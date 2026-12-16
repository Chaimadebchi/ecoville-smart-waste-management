const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const AppError = require('../utils/AppError');

const RECLAMATION_UPLOAD_DIR = path.resolve(__dirname, '../../uploads/reclamations');
const AVATAR_UPLOAD_DIR = path.resolve(__dirname, '../../uploads/avatars');
const MAX_PHOTOS_PER_RECLAMATION = 3;
const MAX_PHOTO_SIZE_BYTES = 5 * 1024 * 1024; // 5 Mo
const MAX_AVATAR_SIZE_BYTES = 2 * 1024 * 1024; // 2 Mo

const ALLOWED_MIME_TO_EXT = Object.freeze({
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
});

fs.mkdirSync(RECLAMATION_UPLOAD_DIR, { recursive: true });
fs.mkdirSync(AVATAR_UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(RECLAMATION_UPLOAD_DIR, { recursive: true });
    cb(null, RECLAMATION_UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt =
      ALLOWED_MIME_TO_EXT[file.mimetype]?.includes(ext)
        ? ext
        : ALLOWED_MIME_TO_EXT[file.mimetype]?.[0] || '.jpg';
    const unique = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}`;
    cb(null, `rec-${unique}${safeExt}`);
  },
});

const fileFilter = (_req, file, cb) => {
  const allowedExts = ALLOWED_MIME_TO_EXT[file.mimetype];
  const ext = path.extname(file.originalname || '').toLowerCase();

  if (!allowedExts || (ext && !allowedExts.includes(ext))) {
    return cb(
      new AppError(
        'Format image non autorisé. Seuls les fichiers JPEG, PNG et WebP sont acceptés.',
        400
      )
    );
  }
  return cb(null, true);
};

const uploader = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: MAX_PHOTO_SIZE_BYTES,
    files: MAX_PHOTOS_PER_RECLAMATION,
  },
}).array('photos', MAX_PHOTOS_PER_RECLAMATION);

const uploadReclamationPhotos = (req, res, next) => {
  if (!req.is('multipart/form-data')) {
    return next();
  }
  return uploader(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError('Chaque image ne doit pas dépasser 5 Mo.', 400));
      }
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(
          new AppError(
            `Vous pouvez joindre au maximum ${MAX_PHOTOS_PER_RECLAMATION} photos par réclamation.`,
            400
          )
        );
      }
      return next(new AppError(`Erreur téléversement : ${err.message}`, 400));
    }
    return next(err);
  });
};

const avatarStorage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(AVATAR_UPLOAD_DIR, { recursive: true });
    cb(null, AVATAR_UPLOAD_DIR);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const safeExt =
      ALLOWED_MIME_TO_EXT[file.mimetype]?.includes(ext)
        ? ext
        : ALLOWED_MIME_TO_EXT[file.mimetype]?.[0] || '.jpg';
    const unique = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}`;
    const uid = req.user?.id || 'user';
    cb(null, `avatar-${uid}-${unique}${safeExt}`);
  },
});

const avatarUploader = multer({
  storage: avatarStorage,
  fileFilter,
  limits: {
    fileSize: MAX_AVATAR_SIZE_BYTES,
    files: 1,
  },
}).single('avatar');

const uploadUserAvatar = (req, res, next) => {
  return avatarUploader(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError('La photo de profil ne doit pas dépasser 2 Mo.', 400));
      }
      return next(new AppError(`Erreur téléversement avatar : ${err.message}`, 400));
    }
    return next(err);
  });
};

module.exports = {
  RECLAMATION_UPLOAD_DIR,
  AVATAR_UPLOAD_DIR,
  MAX_PHOTOS_PER_RECLAMATION,
  MAX_PHOTO_SIZE_BYTES,
  MAX_AVATAR_SIZE_BYTES,
  uploadReclamationPhotos,
  uploadUserAvatar,
};
