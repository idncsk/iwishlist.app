"use client";
import {
  ArchiveIcon,
  CheckCircle2Icon,
  CopyIcon,
  EyeIcon,
  MoreHorizontalIcon,
  PencilIcon,
  RotateCcwIcon,
  Trash2Icon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { deleteList, duplicateList, setListStatus } from "@/app/actions/lists";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { ListStatus } from "@/db/schema";
import { useI18n } from "@/i18n/client";

export function OwnerActions({ id, status, publicPath }: { id: string; status: ListStatus; publicPath: string }) {
  const { t } = useI18n();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [confirmDelete, setConfirmDelete] = useState(false);

  const run = (fn: () => Promise<{ ok: boolean }>, after?: () => void) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) toast.error(t.common.somethingWentWrong);
      else {
        after?.();
        router.refresh();
      }
    });

  return (
    <div className="flex items-center gap-2">
      <Button asChild variant="outline">
        <Link href={`/lists/${id}/edit`}>
          <PencilIcon /> {t.owner.edit}
        </Link>
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label={t.owner.more} disabled={pending}>
            <MoreHorizontalIcon />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem asChild>
            <Link href={publicPath} target="_blank">
              <EyeIcon /> {t.owner.viewAsGuest}
            </Link>
          </DropdownMenuItem>
          <DropdownMenuItem
            onSelect={() =>
              run(
                () => duplicateList(id),
                () => router.push("/dashboard"),
              )
            }
          >
            <CopyIcon /> {t.owner.duplicate}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          {status === "active" ? (
            <>
              <DropdownMenuItem onSelect={() => run(() => setListStatus(id, "fulfilled"))}>
                <CheckCircle2Icon /> {t.owner.markFulfilled}
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => run(() => setListStatus(id, "canceled"))}>
                <ArchiveIcon /> {t.owner.close}
              </DropdownMenuItem>
            </>
          ) : (
            <DropdownMenuItem onSelect={() => run(() => setListStatus(id, "active"))}>
              <RotateCcwIcon /> {t.owner.reopen}
            </DropdownMenuItem>
          )}
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => setConfirmDelete(true)}>
            <Trash2Icon /> {t.owner.delete}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.owner.deleteTitle}</AlertDialogTitle>
            <AlertDialogDescription>{t.owner.deleteBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() =>
                run(
                  () => deleteList(id),
                  () => router.push("/dashboard"),
                )
              }
            >
              {t.owner.deleteConfirm}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
