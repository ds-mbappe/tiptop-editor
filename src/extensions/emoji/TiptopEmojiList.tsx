import { forwardRef, useEffect, useImperativeHandle, useState } from 'react'
import type { KeyDownRef } from '../../types';
import type { EmojiItem } from '@tiptap/extension-emoji';
import { cn } from '@heroui/react';

const EmojiList = forwardRef<KeyDownRef, {
  items: EmojiItem[],
  command: (item: EmojiItem) => void;
}
>(({ items, command }, ref) => {
  const [selectedIndex, setSelectedIndex] = useState(0);

  useImperativeHandle(ref, () => ({
    onKeyDown({ event }: { event: KeyboardEvent }) {
      if (event.key === 'ArrowUp') {
        upHandler();
        return true;
      }

      if (event.key === 'ArrowDown') {
        downHandler();
        return true;
      }

      if (event.key === 'Enter') {
        enterHandler();
        return true;
      }

      return false;
    },
  }));

  useEffect(() => {
    setSelectedIndex(0);
  }, [items]);

  const upHandler = () => {
    setSelectedIndex((prev) => (prev + items.length - 1) % items.length);
  };

  const downHandler = () => {
    setSelectedIndex((prev) => (prev + 1) % items.length);
  };

  const enterHandler = () => {
    selectItem(selectedIndex);
  };

  const selectItem = (index: number) => {
    const item = items[index];
    if (item) {
      command(item);
    }
  };

  return (
    <div className='tt:w-full tt:max-w-[250px] tt:max-h-[500px] tt:bg-background tt:border tt:shadow tt:rounded-2xl tt:flex tt:flex-col tt:gap-1 tt:p-2.5 tt:relative tt:overflow-hidden'>
      <div className='tt:w-full tt:flex tt:flex-col tt:gap-1 tt:overflow-y-auto'>
        {items.length > 0 ? (
          items.map((item, index) => (
            <button
              key={item.name}
              className={cn(
                'tt:w-full tt:h-7 tt:rounded-lg tt:flex tt:gap-1.5 tt:items-center tt:p-2 tt:bg-transparent tt:hover:bg-default/10 tt:cursor-pointer tt:text-muted tt:transition-all',
                selectedIndex === index
                  ? 'tt:bg-default/10 tt:text-accent'
                  : 'tt:hover:text-foreground'
              )}
              data-emoji-name={item.name}
              onClick={() => selectItem(index)}
            >
              {item.fallbackImage ? <img src={item.fallbackImage} width={20} height={20} alt={item.emoji} /> : item.emoji}{' '}
              <span
                title={item.name}
                className='tt:text-sm tt:text-ellipsis tt:overflow-hidden'
              >
                {item.name}
              </span>
            </button>
          ))
        ) : (
          <p className="tt:text-muted tt:text-sm">
            {'No results'}
          </p>
        )}
      </div>
    </div>
  )
})

export default EmojiList