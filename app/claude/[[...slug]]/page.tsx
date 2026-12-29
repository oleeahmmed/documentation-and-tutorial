import { claudeSource } from '@/lib/source';
import {
  DocsBody,
  DocsDescription,
  DocsPage,
  DocsTitle,
  MarkdownCopyButton,
  ViewOptionsPopover,
} from 'fumadocs-ui/layouts/docs/page';
import { notFound } from 'next/navigation';
import { getMDXComponents } from '@/components/mdx';
import type { Metadata } from 'next';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { gitConfig } from '@/lib/shared';

export default async function Page(props: PageProps<'/claude/[[...slug]]'>) {
  const params = await props.params;
  const page = claudeSource.getPage(params.slug);
  if (!page) notFound();

  const MDX = page.data.body;
  const markdownUrl = `${page.url}.md`;

  return (
    <DocsPage toc={page.data.toc} full={page.data.full}>
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
      <div className="flex flex-row gap-2 items-center border-b pb-6">
        <MarkdownCopyButton markdownUrl={markdownUrl} />
        <ViewOptionsPopover
          markdownUrl={markdownUrl}
          githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/content/claude/${encodeURI(page.path)}`}
        />
      </div>
      {/* Prompts are long prose lines: wrap them instead of scrolling sideways */}
      <DocsBody className="[&_pre]:w-full [&_pre]:whitespace-pre-wrap [&_pre]:wrap-anywhere [&_.line]:min-h-4 [&_div:has(>pre)]:max-h-none">
        <MDX
          components={getMDXComponents({
            a: createRelativeLink(claudeSource, page),
          })}
        />
      </DocsBody>
    </DocsPage>
  );
}

export async function generateStaticParams() {
  return claudeSource.generateParams();
}

export async function generateMetadata(
  props: PageProps<'/claude/[[...slug]]'>,
): Promise<Metadata> {
  const params = await props.params;
  const page = claudeSource.getPage(params.slug);
  if (!page) notFound();

  return {
    title: page.data.title,
    description: page.data.description,
  };
}
