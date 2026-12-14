import { Card } from "@/app/admin/ui";
export default function ComponentCard({ title, children, className, desc }: {
  title: string; children: React.ReactNode; className?: string; desc?: string;
}) {
  return <Card title={title} className={className}>
    {desc && <p className="mb-4 text-sm text-gray-500">{desc}</p>}
    <div className="space-y-6">{children}</div>
  </Card>;
}
