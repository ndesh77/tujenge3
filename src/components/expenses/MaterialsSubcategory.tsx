import { motion } from 'framer-motion';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';

interface MaterialsSubcategoryProps {
  value: string;
  onChange: (value: string) => void;
  subcategories: string[];
}

export function MaterialsSubcategory({ value, onChange, subcategories }: MaterialsSubcategoryProps) {
  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.2 }}
      className="card-elevated p-6 border-l-4 border-l-primary"
    >
      <Label className="text-sm font-medium mb-4 block">
        Material Type
      </Label>

      <RadioGroup
        value={value}
        onValueChange={onChange}
        className="grid grid-cols-2 sm:grid-cols-3 gap-3"
      >
        {subcategories.map((subcategory) => (
          <div key={subcategory} className="flex items-center space-x-2">
            <RadioGroupItem value={subcategory} id={`subcat-${subcategory}`} />
            <Label
              htmlFor={`subcat-${subcategory}`}
              className="text-sm font-normal cursor-pointer"
            >
              {subcategory}
            </Label>
          </div>
        ))}
      </RadioGroup>
    </motion.div>
  );
}
