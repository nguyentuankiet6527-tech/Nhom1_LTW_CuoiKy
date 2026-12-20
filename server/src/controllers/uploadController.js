import fs from 'fs/promises';
import AppError from '../utils/AppError.js';
import asyncHandler from '../utils/asyncHandler.js';

const hasValidImageSignature = async (filePath) => {
  const handle = await fs.open(filePath, 'r');
  try {
    const buffer = Buffer.alloc(12);
    const { bytesRead } = await handle.read(buffer, 0, 12, 0);
    if (bytesRead < 3) return false;

    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng =
      bytesRead >= 8 &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a;
    const isGif =
      bytesRead >= 6 &&
      (buffer.toString('ascii', 0, 6) === 'GIF87a' ||
        buffer.toString('ascii', 0, 6) === 'GIF89a');
    const isWebp =
      bytesRead >= 12 &&
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP';

    return isJpeg || isPng || isGif || isWebp;
  } finally {
    await handle.close();
  }
};

export const uploadImage = asyncHandler(async (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Vui lòng chọn tệp ảnh để tải lên', 400));
  }

  if (req.file.size === 0) {
    await fs.unlink(req.file.path).catch(() => {});
    return next(new AppError('Tệp ảnh rỗng, vui lòng chọn ảnh hợp lệ', 400));
  }

  const isValid = await hasValidImageSignature(req.file.path);
  if (!isValid) {
    await fs.unlink(req.file.path).catch(() => {});
    return next(
      new AppError('Nội dung tệp không phải ảnh hợp lệ (JPG, PNG, WEBP hoặc GIF)', 400)
    );
  }

  return res.status(201).json({
    success: true,
    message: 'Tải ảnh lên thành công',
    data: {
      url: `/uploads/${req.file.filename}`,
      filename: req.file.filename,
    },
  });
});
