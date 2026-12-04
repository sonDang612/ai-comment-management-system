"use client";

import { COMMENT_BULK_MAX_SIZE, COMMENT_CONTENT_MAX_LENGTH, COMMENT_NICKNAME_MAX_LENGTH } from "@acms/shared";
import { App, Button, type GetRef, Input, Modal, Table, type TableColumnsType, Typography } from "antd";
import { Plus, Trash2 } from "lucide-react";
import { type CSSProperties, useEffect, useRef } from "react";
import { format, useI18n } from "@/i18n";
import { apiErrorMessage } from "@/lib/api";
import { useCreateComments } from "../api";
import { type CommentDraftRow, useCommentsUiStore } from "../store";

const TABLE_BODY_HEIGHT = 400;
const TABLE_BODY_STYLE = { "--draft-table-body-height": `${TABLE_BODY_HEIGHT}px` } as CSSProperties;

type DraftRowState = "blank" | "complete" | "incomplete";

function draftRowState(row: CommentDraftRow): DraftRowState {
  const hasNickname = row.nickname.trim() !== "";
  const hasContent = row.content.trim() !== "";
  if (hasNickname && hasContent) return "complete";
  return hasNickname || hasContent ? "incomplete" : "blank";
}

export function CreateCommentModal() {
  const { dict } = useI18n();
  const t = dict.comments;
  const { message } = App.useApp();
  const isOpen = useCommentsUiStore((state) => state.isCreateOpen);
  const closeCreate = useCommentsUiStore((state) => state.closeCreate);
  const draftRows = useCommentsUiStore((state) => state.draftRows);
  const addDraftRow = useCommentsUiStore((state) => state.addDraftRow);
  const updateDraftRow = useCommentsUiStore((state) => state.updateDraftRow);
  const removeDraftRow = useCommentsUiStore((state) => state.removeDraftRow);
  const clearDraft = useCommentsUiStore((state) => state.clearDraft);
  const showFirstPage = useCommentsUiStore((state) => state.showFirstPage);
  const createComments = useCreateComments();
  const tableRef = useRef<GetRef<typeof Table>>(null);
  const previousRowCount = useRef(draftRows.length);

  useEffect(() => {
    if (draftRows.length > previousRowCount.current) {
      tableRef.current?.scrollTo({ top: Number.MAX_SAFE_INTEGER });
    }
    previousRowCount.current = draftRows.length;
  }, [draftRows.length]);

  const completeRows = draftRows.filter((row) => draftRowState(row) === "complete");
  const hasIncompleteRows = draftRows.some((row) => draftRowState(row) === "incomplete");
  const canSubmit = completeRows.length > 0 && !hasIncompleteRows;
  const isFull = draftRows.length >= COMMENT_BULK_MAX_SIZE;

  const submit = () => {
    if (!canSubmit) return;
    createComments.mutate(
      { comments: completeRows.map((row) => ({ nickname: row.nickname.trim(), content: row.content.trim() })) },
      {
        onSuccess: (response) => {
          clearDraft();
          closeCreate();
          showFirstPage();
          message.success(format(t.submitted, { count: String(response.items.length) }));
        },
        onError: (error) => {
          message.error(apiErrorMessage(error, dict));
        },
      },
    );
  };

  const fieldStatus = (row: CommentDraftRow, value: string) =>
    draftRowState(row) === "incomplete" && value.trim() === "" ? "error" : undefined;

  const columns: TableColumnsType<CommentDraftRow> = [
    {
      key: "index",
      title: t.rowNumber,
      width: 64,
      align: "center",
      render: (_, __, index) => <span className="text-muted-foreground">{index + 1}</span>,
    },
    {
      key: "nickname",
      title: t.nicknameLabel,
      width: 200,
      render: (_, row) => (
        <Input
          value={row.nickname}
          onChange={(event) => updateDraftRow(row.key, { nickname: event.target.value })}
          placeholder={t.nicknamePlaceholder}
          maxLength={COMMENT_NICKNAME_MAX_LENGTH}
          status={fieldStatus(row, row.nickname)}
          aria-label={t.nicknameLabel}
        />
      ),
    },
    {
      key: "content",
      title: t.contentLabel,
      render: (_, row) => (
        <Input.TextArea
          value={row.content}
          onChange={(event) => updateDraftRow(row.key, { content: event.target.value })}
          placeholder={t.contentPlaceholder}
          maxLength={COMMENT_CONTENT_MAX_LENGTH}
          autoSize={{ minRows: 1, maxRows: 6 }}
          status={fieldStatus(row, row.content)}
          aria-label={t.contentLabel}
        />
      ),
    },
    {
      key: "actions",
      width: 56,
      align: "center",
      render: (_, row) => (
        <Button
          type="text"
          danger
          icon={<Trash2 className="size-4" aria-hidden />}
          onClick={() => removeDraftRow(row.key)}
          aria-label={t.removeRow}
          title={t.removeRow}
        />
      ),
    },
  ];

  return (
    <Modal
      title={t.formTitle}
      open={isOpen}
      onCancel={closeCreate}
      onOk={submit}
      okText={t.submit}
      cancelText={t.cancel}
      okButtonProps={{ disabled: !canSubmit, loading: createComments.isPending }}
      width={960}
      destroyOnHidden
    >
      <div className="[&_.ant-table-body]:h-[var(--draft-table-body-height)]" style={TABLE_BODY_STYLE}>
        <Table<CommentDraftRow>
          ref={tableRef}
          rowKey="key"
          size="small"
          columns={columns}
          dataSource={draftRows}
          pagination={false}
          scroll={{ y: TABLE_BODY_HEIGHT }}
        />
      </div>
      <div className="mt-3 mb-6 flex items-center justify-between gap-2">
        <Button icon={<Plus className="size-4" aria-hidden />} onClick={addDraftRow} disabled={isFull}>
          {t.addRow}
        </Button>
        <div className="flex items-center gap-3 text-sm">
          {hasIncompleteRows && <Typography.Text type="danger">{t.incompleteRows}</Typography.Text>}
          <span className="text-muted-foreground">
            {format(t.rowCount, { count: String(draftRows.length), max: String(COMMENT_BULK_MAX_SIZE) })}
          </span>
        </div>
      </div>
    </Modal>
  );
}
