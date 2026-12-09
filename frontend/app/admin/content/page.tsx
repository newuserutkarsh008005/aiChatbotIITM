import { ContentManager } from "@/components/admin/content-manager";
import { PageHeader } from "@/components/page-header";

export default function AdminContentPage() {
  return (
    <div className="feature-page admin-page">
      <PageHeader
        eyebrow="Administration"
        title="Content management"
        description="Organize DS course material and manage JSON ingestion into the learning index."
      />
      <ContentManager />
    </div>
  );
}
