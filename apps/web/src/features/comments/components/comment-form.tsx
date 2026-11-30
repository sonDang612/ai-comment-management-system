"use client";

import { COMMENT_CONTENT_MAX_LENGTH, COMMENT_NICKNAME_MAX_LENGTH } from "@acms/shared";
import { App, Input, Modal } from "antd";
import { useI18n } from "@/i18n";
import { apiErrorMessage } from "@/lib/api";
import { useCreateComment } from "../api";
import { useCommentsUiStore } from "../store";

export function CreateCommentModal() {
  const { dict } = useI18n();
  const t = dict.comments;
  const { message } = App.useApp();
  const isOpen = useCommentsUiStore((state) => state.isCreateOpen);
  const closeCreate = useCommentsUiStore((state) => state.closeCreate);
  const nicknameDraft = useCommentsUiStore((state) => state.nicknameDraft);
  const setNicknameDraft = useCommentsUiStore((state) => state.setNicknameDraft);
  const draft = useCommentsUiStore((state) => state.draft);
  const setDraft = useCommentsUiStore((state) => state.setDraft);
  const clearDraft = useCommentsUiStore((state) => state.clearDraft);
  const showFirstPage = useCommentsUiStore((state) => state.showFirstPage);
  const createComment = useCreateComment();
  const nickname = nicknameDraft.trim();
  const content = draft.trim();
  const canSubmit = Boolean(nickname && content);

  const submit = () => {
    if (!canSubmit) return;
    createComment.mutate(
      { nickname, content },
      {
        onSuccess: () => {
          clearDraft();
          closeCreate();
          showFirstPage();
          message.success(t.submitted);
        },
        onError: (error) => {
          message.error(apiErrorMessage(error, dict));
        },
      },
    );
  };

  return (
    <Modal
      title={t.formTitle}
      open={isOpen}
      onCancel={closeCreate}
      onOk={submit}
      okText={t.submit}
      cancelText={t.cancel}
      okButtonProps={{ disabled: !canSubmit, loading: createComment.isPending }}
      destroyOnHidden
    >
      <label className="mb-2 block text-sm" htmlFor="comment-nickname">
        {t.nicknameLabel}
      </label>
      <Input
        id="comment-nickname"
        value={nicknameDraft}
        onChange={(event) => setNicknameDraft(event.target.value)}
        placeholder={t.nicknamePlaceholder}
        maxLength={COMMENT_NICKNAME_MAX_LENGTH}
        autoFocus
        className="!mb-4"
      />
      <label className="mb-2 block text-sm" htmlFor="comment-content">
        {t.contentLabel}
      </label>
      <Input.TextArea
        id="comment-content"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder={t.contentPlaceholder}
        maxLength={COMMENT_CONTENT_MAX_LENGTH}
        autoSize={{ minRows: 4, maxRows: 10 }}
        showCount
        className="!mb-8"
      />
    </Modal>
  );
}
