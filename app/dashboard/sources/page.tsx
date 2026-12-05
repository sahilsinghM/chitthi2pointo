import SourceManager from "../../components/SourceManager";

export default function SourcesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-slate-900">Sources</h1>
        <p className="text-sm text-slate-600">
          Add the sites and feeds you pull content from.
        </p>
      </div>
      <SourceManager />
    </div>
  );
}
