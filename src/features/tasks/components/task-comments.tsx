"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Ellipsis, MessageSquare, Pencil, Trash2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { EmptyState } from "@/components/shared/empty-state";
import { Panel } from "@/components/shared/panel";
import { PersonAvatar } from "@/components/shared/person-avatar";
import { RelativeTime } from "@/components/shared/relative-time";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import type { Person } from "@/features/projects/types";
import { useActionSubmit } from "@/hooks/use-action-submit";
import { useActionToast } from "@/hooks/use-action-toast";
import { displayName } from "@/lib/format/display-name";
import { addComment, deleteComment, updateComment } from "../actions";
import { commentSchema, type CommentInput } from "../schemas";
import type { Comment } from "../types";

const formerMember = { id: "former", fullName: "Former member", email: "", avatarUrl: null };

export function TaskComments({
  taskId,
  comments,
  people,
  currentUser,
  canModerate,
}: {
  taskId: string;
  comments: Comment[];
  /** Workspace people, to show authors. */
  people: Person[];
  currentUser: Person | null;
  /** Project managers may delete anyone's comment. */
  canModerate: boolean;
}) {
  const byId = new Map(people.map((person) => [person.id, person]));

  return (
    <Panel
      title="Comments"
      description={comments.length === 0 ? undefined : `${comments.length} ${comments.length === 1 ? "comment" : "comments"}`}
    >
      {comments.length === 0 ? (
        <EmptyState
          size="sm"
          icon={MessageSquare}
          title="No comments yet"
          description="Ask a question, share progress or leave a note for the team."
        />
      ) : (
        <ol className="divide-y">
          {comments.map((comment) => {
            const author = (comment.authorId && byId.get(comment.authorId)) || formerMember;
            const isMine = currentUser !== null && comment.authorId === currentUser.id;
            return (
              <li key={comment.id}>
                <CommentItem
                  comment={comment}
                  author={author}
                  canEdit={isMine}
                  canDelete={isMine || canModerate}
                />
              </li>
            );
          })}
        </ol>
      )}
      <div className="border-t p-4">
        <Composer taskId={taskId} currentUser={currentUser} />
      </div>
    </Panel>
  );
}

function CommentItem({
  comment,
  author,
  canEdit,
  canDelete,
}: {
  comment: Comment;
  author: { id: string; fullName: string; email: string; avatarUrl: string | null };
  canEdit: boolean;
  canDelete: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const { isPending, run } = useActionToast();
  const edited = new Date(comment.updatedAt).getTime() - new Date(comment.createdAt).getTime() > 1000;

  return (
    <article className="flex gap-3 px-4 py-3">
      <PersonAvatar person={author} />
      <div className="min-w-0 flex-1">
        <header className="flex items-center gap-2">
          <span className="truncate text-[13px] font-medium">{displayName(author) || "Former member"}</span>
          <RelativeTime iso={comment.createdAt} className="shrink-0 text-xs text-subtle" />
          {edited ? <span className="text-xs text-subtle">(edited)</span> : null}
          {canEdit || canDelete ? (
            <DropdownMenu modal={false}>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-sm" className="ml-auto" aria-label="Comment actions" disabled={isPending}>
                  <Ellipsis className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-40">
                {canEdit ? (
                  <DropdownMenuItem onSelect={() => setEditing(true)}>
                    <Pencil />
                    Edit
                  </DropdownMenuItem>
                ) : null}
                {canDelete ? (
                  <DropdownMenuItem variant="destructive" onSelect={() => run(() => deleteComment(comment.id))}>
                    <Trash2 />
                    Delete
                  </DropdownMenuItem>
                ) : null}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}
        </header>
        {editing ? (
          <EditComment comment={comment} onDone={() => setEditing(false)} />
        ) : (
          <p className="mt-1 text-[13px] leading-relaxed break-words whitespace-pre-line">{comment.body}</p>
        )}
      </div>
    </article>
  );
}

function EditComment({ comment, onDone }: { comment: Comment; onDone: () => void }) {
  const form = useForm<CommentInput>({ resolver: zodResolver(commentSchema), defaultValues: { body: comment.body } });
  const { isPending, submit } = useActionSubmit(form.setError);
  const error = form.formState.errors.body?.message;

  return (
    <form
      noValidate
      className="mt-2 flex flex-col gap-2"
      onSubmit={form.handleSubmit((values) => submit(() => updateComment(comment.id, values), { onSuccess: onDone }))}
    >
      <Textarea
        aria-label="Edit comment"
        autoFocus
        rows={3}
        maxLength={5000}
        className="resize-y text-[13px]"
        aria-invalid={error ? true : undefined}
        onKeyDown={(event) => {
          if (event.key === "Escape") onDone();
        }}
        {...form.register("body")}
      />
      {error ? <p className="text-xs text-danger">{error}</p> : null}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" size="sm" disabled={isPending || !form.formState.isDirty}>
          {isPending ? "Saving…" : "Save"}
        </Button>
      </div>
    </form>
  );
}

function Composer({ taskId, currentUser }: { taskId: string; currentUser: Person | null }) {
  const form = useForm<CommentInput>({ resolver: zodResolver(commentSchema), defaultValues: { body: "" } });
  const { isPending, feedback, submit } = useActionSubmit(form.setError);
  const error = form.formState.errors.body?.message ?? (feedback?.type === "error" ? feedback.message : undefined);

  const onSubmit = form.handleSubmit((values) =>
    submit(() => addComment(taskId, values), { onSuccess: () => form.reset({ body: "" }) }),
  );

  return (
    <form noValidate onSubmit={onSubmit} className="flex gap-3">
      {currentUser ? <PersonAvatar person={currentUser} /> : null}
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Textarea
          aria-label="Write a comment"
          placeholder="Write a comment…"
          rows={2}
          maxLength={5000}
          className="resize-y text-[13px]"
          aria-invalid={error ? true : undefined}
          onKeyDown={(event) => {
            // Ctrl/Cmd + Enter sends, like most chat and issue tools.
            if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              void onSubmit();
            }
          }}
          {...form.register("body")}
        />
        <div className="flex items-center justify-between gap-2">
          {error ? (
            <p className="text-xs text-danger">{error}</p>
          ) : (
            <p className="hidden text-xs text-subtle sm:block">Ctrl + Enter to send</p>
          )}
          <Button type="submit" size="sm" disabled={isPending} className="ml-auto">
            {isPending ? "Sending…" : "Comment"}
          </Button>
        </div>
      </div>
    </form>
  );
}
