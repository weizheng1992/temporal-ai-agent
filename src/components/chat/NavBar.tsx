import { memo } from "react";

const NavBar = memo(({ title }: { title: string }) => {
  return (
    <nav className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/80 backdrop-blur-sm dark:border-gray-800 dark:bg-gray-950/80">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <div className="flex items-center">
            <span className="text-xl font-semibold tracking-tight text-gray-900 dark:text-white">
              {title}
            </span>
          </div>
        </div>
      </div>
    </nav>
  );
});

NavBar.displayName = "NavBar";

export default NavBar;
