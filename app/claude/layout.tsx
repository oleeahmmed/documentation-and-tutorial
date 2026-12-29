import { claudeSource } from '@/lib/source';
import { DocsLayout } from 'fumadocs-ui/layouts/docs';
import { baseOptions } from '@/lib/layout.shared';

export default function Layout({ children }: LayoutProps<'/claude'>) {
  return (
    <DocsLayout tree={claudeSource.getPageTree()} {...baseOptions()}>
      {children}
    </DocsLayout>
  );
}
