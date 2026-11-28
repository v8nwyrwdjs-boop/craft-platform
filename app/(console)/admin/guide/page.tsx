import type { Metadata } from "next";
import { ConsoleHead } from "@/components/console-parts";
import { probeChat, requireStaff } from "@/lib/admin";

export const metadata: Metadata = { title: "Руководство" };

const chatState = {
  ready: "таблицы созданы, чат работает",
  missing: "таблиц нет, миграция 202611280001 не применена, раздел чатов не будет работать",
  unknown: "проверить не удалось, повторите позже",
} as const;

export default async function GuidePage() {
  const staff = await requireStaff({ next: "/admin/guide" });
  const chat = await probeChat(staff.supabase);

  return (
    <>
      <ConsoleHead title="Руководство" lead="Коротко о том, кто что делает в консоли и что должно быть настроено в базе." />

      <section className="f-console__section" aria-labelledby="guide-roles">
        <h2 id="guide-roles">Роли</h2>
        <ul className="f-steps">
          <li>
            <strong>Наставник</strong>
            <span>Видит учеников, их проекты и работы. Пишет обратную связь и отвечает в открытых чатах. Доступы и чаты не меняет.</span>
          </li>
          <li>
            <strong>Администратор</strong>
            <span>Всё, что умеет наставник. Дополнительно решает по заявкам, открывает и закрывает доступ к программе, открывает и закрывает чаты.</span>
          </li>
          <li>
            <strong>Как выдаётся роль</strong>
            <span>
              Роль хранится в закрытых данных пользователя в Supabase Auth (app_metadata) и задаётся владельцем проекта. Из сайта её изменить нельзя, поэтому пользователь не может выдать роль себе сам.
            </span>
          </li>
        </ul>
      </section>

      <section className="f-console__section" aria-labelledby="guide-work">
        <h2 id="guide-work">Рабочий порядок</h2>
        <ul className="f-steps">
          <li>
            <strong>Заявки</strong>
            <span>По каждой заявке откройте доступ или отклоните её. Решение можно пересмотреть: закрытый доступ возвращается кнопкой.</span>
          </li>
          <li>
            <strong>Работы</strong>
            <span>Прочитайте ответ, напишите обратную связь и выберите статус. «Нужны доработки» возвращает работу ученику, «Принято» закрывает её.</span>
          </li>
          <li>
            <strong>Чаты</strong>
            <span>У каждого ученика один чат с командой. Открывает его администратор и только ученику с активным доступом. Ответить может любой сотрудник, пока чат открыт. Сообщения нельзя править и удалять.</span>
          </li>
          <li>
            <strong>Ученики</strong>
            <span>Поиск по имени, статус доступа, число проектов и переход в чат. Адреса почты в консоли не показываются.</span>
          </li>
        </ul>
      </section>

      <section className="f-console__section" aria-labelledby="guide-db">
        <h2 id="guide-db">Что должно быть в базе</h2>
        <ul className="f-steps">
          <li>
            <strong>Основные таблицы</strong>
            <span>Профили, зачисления, проекты, прогресс, работы и обратная связь создаются файлом supabase/schema.sql.</span>
          </li>
          <li>
            <strong>Лист ожидания</strong>
            <span>Запись с сайта попадает в заявки после миграции 202611250001. Пока её нет, форма на сайте сообщит об ошибке.</span>
          </li>
          <li>
            <strong>Чат</strong>
            <span>Сейчас: {chatState[chat]}.</span>
          </li>
          <li>
            <strong>Кто применяет миграции</strong>
            <span>Владелец проекта, в SQL Editor панели Supabase. Сайт базу сам не меняет.</span>
          </li>
        </ul>
      </section>

      <section className="f-console__section" aria-labelledby="guide-safety">
        <h2 id="guide-safety">Безопасность</h2>
        <p className="f-lead">
          Каждая страница и каждое действие консоли проверяют роль на сервере, а база дополнительно ограничивает доступ правилами RLS. Автор обратной связи и сообщений берётся из сессии, не из формы. Консоль закрыта от поисковиков.
        </p>
      </section>
    </>
  );
}
