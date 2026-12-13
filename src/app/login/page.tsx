import LoginForm from "./LoginForm";

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return (
    <div className="mx-auto grid max-w-md px-4 py-12">
      <div className="panel">
        <h1 className="text-2xl font-extrabold text-brand-900">Đăng nhập</h1>
        <p className="mt-1 mb-6 text-sm text-slate-600">
          Học sinh dùng mã học sinh do thầy/cô cấp. Giáo viên dùng email.
        </p>
        <LoginForm next={next ?? "/"} />
        <p className="mt-5 text-sm text-slate-500">Quên mật khẩu? Em nhờ thầy/cô đặt lại trong trang quản trị.</p>
      </div>
    </div>
  );
}
