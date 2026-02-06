import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BookOpen, ChevronLeft, ChevronRight, X, Maximize2, Heart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useScriptureBookmarks } from '@/hooks/useScriptureBookmarks';

interface ScriptureVerse {
  reference: string;
  text: string;
  theme: string;
}

const HOUSE_BUILDING_VERSES: ScriptureVerse[] = [
  {
    reference: 'Luke 14:28-30',
    text: '"For which of you, intending to build a tower, does not sit down first and count the cost, whether he has enough to finish it— lest, after he has laid the foundation, and is not able to finish, all who see it begin to mock him, saying, \'This man began to build and was not able to finish.\'"',
    theme: 'Counting the Cost',
  },
  {
    reference: 'Psalm 127:1',
    text: '"Unless the LORD builds the house, they labor in vain who build it; unless the LORD guards the city, the watchman stays awake in vain."',
    theme: 'Building with God',
  },
  {
    reference: 'Proverbs 24:3-4',
    text: '"By wisdom a house is built, and by understanding it is established; by knowledge the rooms are filled with all precious and pleasant riches."',
    theme: 'Wisdom in Building',
  },
  {
    reference: 'Colossians 3:23',
    text: '"And whatever you do, do it heartily, as to the Lord and not to men."',
    theme: 'Work Diligence',
  },
  {
    reference: 'Hebrews 3:4',
    text: '"For every house is built by someone, but He who built all things is God."',
    theme: 'The Master Builder',
  },
  {
    reference: 'Proverbs 21:5',
    text: '"The plans of the diligent lead surely to plenty, but those of everyone who is hasty, surely to poverty."',
    theme: 'Diligent Planning',
  },
  {
    reference: 'Matthew 7:24-25',
    text: '"Therefore whoever hears these sayings of Mine, and does them, I will liken him to a wise man who built his house on the rock: and the rain descended, the floods came, and the winds blew and beat on that house; and it did not fall, for it was founded on the rock."',
    theme: 'A Sure Foundation',
  },
  {
    reference: 'Proverbs 14:1',
    text: '"The wise woman builds her house, but the foolish pulls it down with her hands."',
    theme: 'Building Wisely',
  },
];

interface ScriptureCarouselProps {
  variant?: 'banner' | 'compact' | 'inline';
  className?: string;
}

export function ScriptureCarousel({ variant = 'banner', className }: ScriptureCarouselProps) {
  const [currentIndex, setCurrentIndex] = useState(() => 
    Math.floor(Math.random() * HOUSE_BUILDING_VERSES.length)
  );
  const [isExpanded, setIsExpanded] = useState(false);
  const [isDismissed, setIsDismissed] = useState(false);
  const { toggleBookmark, isBookmarked } = useScriptureBookmarks();

  // Auto-rotate every 30 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % HOUSE_BUILDING_VERSES.length);
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  const goNext = useCallback(() => {
    setCurrentIndex(prev => (prev + 1) % HOUSE_BUILDING_VERSES.length);
  }, []);

  const goPrev = useCallback(() => {
    setCurrentIndex(prev => (prev - 1 + HOUSE_BUILDING_VERSES.length) % HOUSE_BUILDING_VERSES.length);
  }, []);

  if (isDismissed) return null;

  const verse = HOUSE_BUILDING_VERSES[currentIndex];

  if (variant === 'compact') {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={cn(
          "relative rounded-xl border border-primary/15 bg-primary/5 p-3",
          className
        )}
      >
        <div className="flex items-start gap-2">
          <BookOpen className="h-4 w-4 text-primary/60 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <AnimatePresence mode="wait">
              <motion.div
                key={currentIndex}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -10 }}
                transition={{ duration: 0.3 }}
              >
                <p className="text-xs text-muted-foreground italic leading-relaxed line-clamp-2">
                  {verse.text}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-[10px] text-primary/70 font-semibold">
                    — {verse.reference} (NKJV)
                  </p>
                  <button
                    onClick={() => toggleBookmark(verse.reference)}
                    className="transition-colors shrink-0"
                    aria-label={isBookmarked(verse.reference) ? 'Remove bookmark' : 'Bookmark verse'}
                  >
                    <Heart className={cn(
                      "h-3 w-3",
                      isBookmarked(verse.reference) 
                        ? "fill-destructive text-destructive" 
                        : "text-muted-foreground/40 hover:text-destructive/70"
                    )} />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>
          <button
            onClick={goNext}
            className="text-muted-foreground/40 hover:text-primary transition-colors shrink-0"
            aria-label="Next verse"
          >
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </motion.div>
    );
  }

  if (variant === 'inline') {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className={cn(
          "flex items-center gap-2 text-xs text-muted-foreground/70 italic",
          className
        )}
      >
        <BookOpen className="h-3 w-3 shrink-0" />
        <AnimatePresence mode="wait">
          <motion.span
            key={currentIndex}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="truncate"
          >
            "{verse.text.slice(1, 80)}…" — {verse.reference}
          </motion.span>
        </AnimatePresence>
        <button onClick={goNext} className="hover:text-primary transition-colors shrink-0">
          <ChevronRight className="h-3 w-3" />
        </button>
      </motion.div>
    );
  }

  // Default: banner variant
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        "relative rounded-xl border border-primary/15 overflow-hidden",
        "bg-gradient-to-r from-primary/5 via-primary/8 to-accent/5",
        className
      )}
    >
      <div className="p-4">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-lg bg-primary/10 flex items-center justify-center">
              <BookOpen className="h-3.5 w-3.5 text-primary" />
            </div>
            <div>
              <span className="text-xs font-semibold text-primary/80">{verse.theme}</span>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => toggleBookmark(verse.reference)}
            >
              <Heart className={cn(
                "h-3 w-3",
                isBookmarked(verse.reference) 
                  ? "fill-destructive text-destructive" 
                  : "text-muted-foreground"
              )} />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setIsExpanded(!isExpanded)}
            >
              <Maximize2 className="h-3 w-3 text-muted-foreground" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-6 w-6"
              onClick={() => setIsDismissed(true)}
            >
              <X className="h-3 w-3 text-muted-foreground" />
            </Button>
          </div>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentIndex}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            transition={{ duration: 0.3 }}
          >
            <p className={cn(
              "text-sm text-foreground/80 italic leading-relaxed",
              !isExpanded && "line-clamp-2"
            )}>
              {verse.text}
            </p>
            <p className="text-xs text-primary/70 font-semibold mt-2">
              — {verse.reference} (NKJV)
            </p>
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-3 pt-2 border-t border-primary/10">
          <button
            onClick={goPrev}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            Previous
          </button>
          <div className="flex gap-1">
            {HOUSE_BUILDING_VERSES.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrentIndex(i)}
                className={cn(
                  "w-1.5 h-1.5 rounded-full transition-all",
                  i === currentIndex
                    ? "bg-primary w-4"
                    : "bg-primary/20 hover:bg-primary/40"
                )}
              />
            ))}
          </div>
          <button
            onClick={goNext}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-primary transition-colors"
          >
            Next
            <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </motion.div>
  );
}
