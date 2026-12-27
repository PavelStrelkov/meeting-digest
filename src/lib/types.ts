/** Задача, которую модель вытащила из расшифровки. */
export type DigestTask = {
  /** Что нужно сделать: «Подготовить макет». */
  title: string;
  /** Кто отвечает. `null`, если ответственного на встрече не назвали. */
  assignee: string | null;
  /** Срок. `null`, если срок именно этой задачи не называли. */
  due: string | null;
};

/** Результат разбора встречи. */
export type MeetingDigest = {
  summary: string;
  tasks: DigestTask[];
};

/** Ответ успешного запроса `POST /api/summarize`. */
export type SummarizeSuccess = MeetingDigest & {
  meta: {
    model: string;
    durationMs: number;
  };
};

/** Ответ с ошибкой `POST /api/summarize`. */
export type SummarizeFailure = {
  error: {
    code: string;
    message: string;
    retryable: boolean;
  };
};
