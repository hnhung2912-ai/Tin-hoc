import ComingSoon from "@/components/ComingSoon";
import { requireProfile } from "@/lib/auth";

export default async function Page() {
  await requireProfile();
  return (
    <ComingSoon
      title="Ôn tập bằng trò chơi"
      step="bước 4"
      items={[
    "Trắc nghiệm tính giờ, ghép cặp, sắp xếp thứ tự, ô chữ",
    "Bảng xếp hạng theo lớp",
      ]}
    />
  );
}
