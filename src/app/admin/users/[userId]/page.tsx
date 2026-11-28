import { LearnerWorkspaceClient } from "./workspace-client";

export const metadata = { title: "Learner Workspace | CEO JACK Learning Hub", robots: { index: false, follow: false } };

export default async function LearnerWorkspacePage({ params }: { params: Promise<{ userId: string }> }) {
  const { userId } = await params;
  return <LearnerWorkspaceClient userId={userId} />;
}
