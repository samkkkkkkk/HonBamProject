import apiClient from '@/config/axiosConfig';
import { UPLOAD } from '@/config/host-config';
import { shrinkImage } from '@/util/shrinkImage';
import axios from 'axios';

export const uploadApi = {
  getProfilePresigned: async (payload) => {
    const res = await apiClient.post(`${UPLOAD}/presigned/profile`, payload);
    return res.data;
  },

  putToS3: async ({ uploadUrl, file }) => {
    await axios.put(uploadUrl, file, {
      headers: {
        'Content-Type': file.type,
      },
    });
  },

  /** 프로필 사진을 줄여서 올리고, 회원 정보에 저장할 키를 돌려준다. */
  uploadProfilePhoto: async (original) => {
    const file = await shrinkImage(original, 512);
    const { uploadUrl, fileKey } = await uploadApi.getProfilePresigned({
      fileName: file.name,
      contentType: file.type,
      fileSize: file.size,
    });
    try {
      await uploadApi.putToS3({ uploadUrl, file });
    } catch (error) {
      // 저장소의 XML 응답이 화면에 나오지 않도록 원인만 남긴다
      throw new Error('프로필 사진 업로드 실패', { cause: error });
    }
    return fileKey;
  },
};
