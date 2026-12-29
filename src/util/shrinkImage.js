// 줄인 사진의 형식. gif는 움직임이 사라지므로 줄이지 않는다.
const OUTPUT_TYPES = {
  'image/jpeg': 'image/jpeg',
  'image/png': 'image/webp', // 투명한 부분을 유지하면서 png보다 작다
};

const EXTENSIONS = {
  'image/jpeg': '.jpg',
  'image/webp': '.webp',
  'image/png': '.png', // webp로 저장하지 못하는 브라우저(Safari)
};

/**
 * 올리기 전에 사진의 긴 쪽을 maxSize 이하로 줄인다.
 * 줄일 수 없거나 줄여도 작아지지 않으면 원본을 그대로 돌려준다.
 * @param {File} file
 * @param {number} [maxSize] 픽셀
 * @returns {Promise<File>}
 */
export const shrinkImage = async (file, maxSize = 1200) => {
  const outputType = OUTPUT_TYPES[file.type];
  if (!outputType) {
    return file;
  }

  try {
    // 휴대폰 사진에 기록된 회전 방향을 반영한다
    const bitmap = await createImageBitmap(file, {
      imageOrientation: 'from-image',
    });
    const scale = Math.min(1, maxSize / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();

    const blob = await new Promise((resolve) => {
      canvas.toBlob(resolve, outputType, 0.8);
    });
    if (!blob || blob.size >= file.size) {
      return file;
    }
    const name = file.name.replace(/\.[^.]+$/, '') + EXTENSIONS[blob.type];
    return new File([blob], name, { type: blob.type });
  } catch (err) {
    console.error('사진을 줄이지 못해 원본을 올립니다:', err);
    return file;
  }
};
