import apiClient from '@/config/axiosConfig';
import { shrinkImage } from '@/util/shrinkImage';

/** 서버가 알려준 거절 사유(크기 초과 등)가 있으면 그대로 보여준다. */
export function getUploadErrorMessage(error) {
  const data = error?.response?.data;
  const reason = typeof data === 'string' ? data : data?.message;
  return reason || '파일 업로드에 실패했습니다.';
}

export async function getPresignedUrls(files, mediaPurpose) {
  const body = files.map((f) => ({
    fileName: f.name,
    contentType: f.type,
    mediaPurpose,
    fileSize: f.size,
  }));

  const presignRes = await apiClient.post('/api/upload/presigned', body);
  return presignRes.data;
}

export async function uploadToS3(filesOrFile, mediaPurpose) {
  if (!mediaPurpose) {
    throw new Error('mediaPurpose가 필요합니다.');
  }

  // 큰 사진을 한꺼번에 펼치면 메모리를 많이 쓰므로 한 장씩 줄인다
  const files = [];
  for (const file of [filesOrFile].flat()) {
    files.push(await shrinkImage(file));
  }

  const presignedList = await getPresignedUrls(files, mediaPurpose);

  // 요청/응답 개수 불일치 방어
  if (!Array.isArray(presignedList) || presignedList.length !== files.length) {
    throw new Error('presigned 응답 개수 불일치');
  }

  const results = await Promise.all(
    presignedList.map(async (p, idx) => {
      const file = files[idx];
      const contentType = file.type || 'application/octet-stream';

      const putRes = await fetch(p.uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': contentType },
        body: file,
      });

      if (!putRes.ok) {
        throw new Error(`S3 업로드 실패: ${file.name} (${putRes.status})`);
      }

      return {
        fileKey: p.fileKey,
        fileName: file.name,
        fileSize: file.size,
        contentType,
        mediaPurpose,
      };
    })
  );

  return results;
}
