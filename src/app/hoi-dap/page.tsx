import ComingSoon from "@/components/ComingSoon";
import { requireProfile } from "@/lib/auth";

export default async function Page() {
  await requireProfile();
  return (
    <ComingSoon
      title="Hỏi đáp với trợ lý AI"
      step="bước 5"
      items={[
    "Chỉ trả lời trong phạm vi môn Tin học",
    "Dựa trên kiến thức trọng tâm giáo viên đăng",
      ]}
    />
  );
}
