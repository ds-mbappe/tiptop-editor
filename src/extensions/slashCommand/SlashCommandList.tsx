import {
  useState,
  useImperativeHandle,
  forwardRef,
  useEffect,
} from 'react';
import type { SlashCommandGroupProps, SlashCommandGroupCommandsProps, KeyDownRef } from '../../types';
import { cn, Separator } from '@heroui/react';
import CommandIcon from '../../components/ui/CommandIcon';

const SlashCommandList = forwardRef<KeyDownRef, {
  items: SlashCommandGroupProps[];
  command: (item: SlashCommandGroupCommandsProps) => void;
}>(({ items, command }, ref) => {
  const flatItems: SlashCommandGroupCommandsProps[] = items.flatMap(group => group.commands);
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
    setSelectedIndex((prev) => (prev + flatItems.length - 1) % flatItems.length);
  };

  const downHandler = () => {
    setSelectedIndex((prev) => (prev + 1) % flatItems.length);
  };

  const enterHandler = () => {
    selectItem(selectedIndex);
  };

  const selectItem = (index: number) => {
    const item = flatItems[index];
    if (item) {
      command(item);
    }
  };

  return (
    <div
      aria-label="Command menu"
      className='tt:w-[200px] tt:bg-background tt:border tt:shadow tt:rounded-2xl tt:flex tt:flex-col tt:gap-2 tt:p-2.5 tt:relative tt:overflow-y-auto'
      style={{ maxHeight: 'var(--slash-available-height, none)' }}
    >
      {items.length > 0 ? (
        items.map((group, groupIndex) => (
          <div key={group.key} className='tt:flex tt:flex-col tt:gap-2'>
            <div className='tt:w-full tt:items-start tt:flex tt:flex-col tt:gap-1'>
              <p className='tt:px-1 tt:text-sm tt:font-medium tt:text-foreground'>
                {group.title}
              </p>

              {group.commands.map((item, index) => {
                const globalIndex = items
                  .slice(0, groupIndex)
                  .reduce((acc, g) => acc + g.commands.length, 0) + index;

                return (
                  <button
                    key={item.key}
                    type='button'
                    className={cn(
                      'tt:w-full tt:h-8 tt:rounded-lg tt:flex tt:gap-1.5 tt:items-center tt:p-2 tt:bg-transparent tt:hover:bg-default/10 tt:cursor-pointer tt:text-muted tt:transition-all',
                      selectedIndex === globalIndex
                        ? 'tt:bg-default/10 tt:text-accent'
                        : 'tt:hover:text-foreground'
                    )}
                    onClick={() => selectItem(globalIndex)}
                  >
                    <div>
                      <CommandIcon icon={item.icon} />
                    </div>

                    <span className='tt:text-sm'>{item.title}</span>
                  </button>
                );
              })}
            </div>

            {groupIndex !== items.length - 1 &&
              <Separator />
            }
          </div>
        ))
      ) : (
        <p className="tt:text-muted tt:text-sm">
          {'No results'}
        </p>
      )}
    </div>
  );
});

export default SlashCommandList;
