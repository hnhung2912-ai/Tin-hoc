import ComingSoon from "@/components/ComingSoon";
import { requireProfile } from "@/lib/auth";

export default async function Page() {
  await requireProfile();
  return (
    <ComingSoon
      title="Kiểm tra 15 phút"
      step="bước 3"
      items={[
    "Đề do giáo viên mở theo lịch",
    "Đếm ngược, trộn câu hỏi, tự chấm trắc nghiệm",
      ]}
    />
  );
}
