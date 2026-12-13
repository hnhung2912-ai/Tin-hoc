import ComingSoon from "@/components/ComingSoon";
import { requireProfile } from "@/lib/auth";

export default async function Page() {
  await requireProfile();
  return (
    <ComingSoon
      title="Kiến thức trọng tâm"
      step="bước 6"
      items={[
    "Bài học theo lớp và chủ đề",
    "Tóm tắt ý chính, hình minh họa, file tải về",
    "Tìm kiếm, đánh dấu bài cần ôn lại, flashcard",
      ]}
    />
  );
}
