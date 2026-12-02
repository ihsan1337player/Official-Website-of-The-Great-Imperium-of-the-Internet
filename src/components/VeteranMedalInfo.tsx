import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { MedalImage } from '@/components/VeteranMedal';

type VeteranMedalInfoProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  ownerName?: string;
};

export function VeteranMedalInfo({ open, onOpenChange, ownerName }: VeteranMedalInfoProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm border-2 border-primary text-center">
        <DialogHeader>
          <div className="mx-auto mb-2 flex justify-center">
            <MedalImage height={96} />
          </div>
          <DialogTitle className="font-serif text-2xl uppercase tracking-widest text-primary">Veteran Medal</DialogTitle>
          <DialogDescription className="space-y-3 pt-2 text-sm leading-relaxed text-foreground">
            <p>
              The Veteran Medal is the empire's highest mark of standing. It is worn by members of the
              High Command and by any citizen who has been pledged for at least two and a half years.
            </p>
            {ownerName && (
              <p className="font-bold text-primary">
                This medal is worn by {ownerName}.
              </p>
            )}
          </DialogDescription>
        </DialogHeader>
      </DialogContent>
    </Dialog>
  );
}
