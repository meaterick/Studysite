import "server-only";
import type { AssignmentSource as AssignmentSpec } from "@/content/types";
import { courseDocuments } from "@/content/course";
import { parseMarkdown } from "@/content/markdown";
import Inline from "@/components/Inline";
import { BlocksRenderer } from "@/components/MarkdownBlocks";
import type { WorkspaceTaskView } from "@/components/assignment/Workspace";

// 과제 명세를 화면용 데이터로 바꾼다. 과제 설명·답안 안내 문구는 콘텐츠(신뢰할 수 있는 문자열)라
// 서버에서 수식까지 렌더링해 클라이언트 컴포넌트에 React 노드로 넘긴다.

function Intro({ md }: { md: string }) {
  return <BlocksRenderer blocks={parseMarkdown(md)} />;
}

export function workspaceTasks(spec: AssignmentSpec): WorkspaceTaskView[] {
  return spec.tasks.map((task) => ({
    id: task.id,
    title: task.title,
    optional: task.tier !== "core",
    tier: task.tier,
    intro: <Intro md={task.instructions} />,
    cells: task.cells.map((c) =>
      c.kind === "code"
        ? { id: c.id, kind: "code" as const, lang: c.lang, label: c.label, starter: c.starter }
        : {
            id: c.id,
            kind: "text" as const,
            prompt: <Inline text={c.prompt} />,
            placeholder: c.placeholder,
            minChars: c.minChars,
            template: c.template,
          }
    ),
  }));
}

export function courseDocFiles(spec: AssignmentSpec): { path: string; content: string }[] | undefined {
  return spec.provideCourseDocs ? courseDocuments() : undefined;
}
