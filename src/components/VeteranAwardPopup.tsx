import { useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { isVeteran } from '@/lib/veteran';
import { Button } from '@/components/ui/button';
import { MedalImage } from '@/components/VeteranMedal';
import { VeteranMedalInfo } from '@/components/VeteranMedalInfo';

const STORAGE_PREFIX = 'veteran-medal-seen-';

export function VeteranAwardPopup() {
  const { profile, loading } = useAuth();
  const [showAward, setShowAward] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  useEffect(() => {
    if (loading || !profile) return;
    if (!isVeteran(profile)) return;
    const key = `${STORAGE_PREFIX}${profile.user_id}`;
    if (localStorage.getItem(key)) return;
    setShowAward(true);
    localStorage.setItem(key, '1');
  }, [loading, profile]);

  if (!profile) return null;

  return (
    <>
      {showAward && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Veteran medal awarded"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
        >
          <div className="w-full max-w-md border-4 border-secondary bg-white p-8 text-center shadow-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.3em] text-secondary">Imperial Citation</p>
            <div className="my-6 flex justify-center">
              <MedalImage height={120} />
            </div>
            <h2 className="font-serif text-3xl font-bold text-primary">Medal Earned!</h2>
            <p className="mt-3 text-sm leading-relaxed text-foreground">
              Congratulations! In recognition of your service and dedication, you have been awarded the
              Veteran Medal. It now shines beside your name across the empire.
            </p>
            <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setShowAward(false);
                  setShowInfo(true);
                }}
                className="border-2 border-primary font-bold uppercase tracking-wider text-primary hover:bg-primary/5"
              >
                About this medal
              </Button>
              <Button
                type="button"
                onClick={() => setShowAward(false)}
                className="border-2 border-primary bg-primary font-bold uppercase tracking-wider text-secondary hover:bg-primary/90"
              >
                Accept with honor
              </Button>
            </div>
          </div>
        </div>
      )}

      <VeteranMedalInfo open={showInfo} onOpenChange={setShowInfo} ownerName={profile.username} />
    </>
  );
}
