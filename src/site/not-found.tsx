import { Link } from './_components/link';
import { Passage } from '@unknown-arts/uads/components/ovid';
import { PageTitle } from '@unknown-arts/uads/components/page-title';
import { wide } from '@unknown-arts/uads/components/section';
import { link } from '@unknown-arts/uads/components/type';
import { Site } from './_components/site';

// The page for an address that leads nowhere. It ends, as the pages about him do, on a part of Daedalus's story: the labyrinth he built,
// with so many winding ways that he could hardly find the door again himself.

export default function NotFound() {
  return (
    <Site in="not-found">
      <div className={wide}>
        <PageTitle title="Page not found">This page could not be found. You can go back home, or open Design Studio.</PageTitle>
        <nav aria-label="Ways back" className="flex flex-wrap gap-x-7 gap-y-3 text-[17px]">
          <Link to="home" className={link}>Home</Link>
          <Link to="work" className={link}>Work</Link>
          <Link to="writing" className={link}>Writing</Link>
          <Link to="design-studio" className={link}>Design Studio</Link>
        </nav>
      </div>
      <Passage of="lost" />
    </Site>
  );
}
