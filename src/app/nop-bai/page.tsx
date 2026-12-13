import ComingSoon from "@/components/ComingSoon";
import { requireProfile } from "@/lib/auth";

export default async function Page() {
  await requireProfile();
  return (
    <ComingSoon
      title="Nộp bài thực hành"
      step="bước 2"
      items={[
    "Danh sách bài giáo viên giao, hạn nộp",
    "Tải lên docx, pptx, xlsx, ảnh, video hoặc dán link",
    "Xem trạng thái, điểm và nhận xét",
      ]}
    />
  );
}
