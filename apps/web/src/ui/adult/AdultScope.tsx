import { createContext, useContext, type ReactNode } from 'react';

const InAdultScope = createContext(false);

/** True inside an `AdultScope`: a dialog opened there (rendered elsewhere in the page) carries `data-adult` too. */
export const useAdultScope = () => useContext(InAdultScope);

/**
 * The root of a surface only adults use (the adult area; D-105): a `div` marked `data-adult`, under which every Button
 * is paper (flat, no edge), and a context that carries the mark into dialogs, which render outside this element.
 */
export function AdultScope({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <InAdultScope.Provider value>
      <div data-adult="" className={className}>{children}</div>
    </InAdultScope.Provider>
  );
}
