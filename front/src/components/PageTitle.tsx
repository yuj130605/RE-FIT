interface PageTitleProps {
  title: string;
}

export default function PageTitle({ title }: PageTitleProps) {
  return (
    <div className="bg-white px-6 py-6">
      <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
    </div>
  );
}
