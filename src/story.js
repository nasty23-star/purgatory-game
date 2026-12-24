const p = (ru, en) => ({ ru, en });
const m = (cls, ru, en, when) => ({
  cls,
  text: p(ru, en),
  ...(when ? { when } : {}),
});
const c = (id, ru, en, next, effects = {}, extra = {}) => ({
  id,
  label: p(ru, en),
  next,
  effects,
  ...extra,
});

export const STORY = {
  start: "act1.arrival",
  acts: {
    1: p("Рутина", "Routine"),
    2: p("Трещины", "Cracks"),
    3: p("Кризис", "Crisis"),
    4: p("Голос", "The Voice"),
    5: p("Орбита", "Orbit"),
  },

  journals: {
    protocol: {
      order: 1,
      title: p("Запись о «Чистилище»", "The Purgatory Record"),
      text: p(
        "СЛУЖЕБНАЯ ЗАПИСЬ № 001. Если я не подтвержу свои полномочия лично до выхода «Ковчега» на орбиту, управление переходит протоколу «Чистилище». Без исключений. Колонистов не будить. Доктора не будить. — Капитан И. Рейнхардт.",
        "SERVICE RECORD No. 001. If I have not confirmed my authority in person before ARK enters orbit, command transfers to the Purgatory Protocol. No exceptions. Do not wake the colonists. Do not wake the doctor. — Capt. I. Reinhardt.",
      ),
    },
    earth: {
      order: 2,
      title: p("Новый Орлеан", "New Orleans"),
      text: p(
        "ЛИЧНЫЙ ЖУРНАЛ КАПИТАНА. Последний год на Земле. Новый Орлеан, купол «Тюльпан». Когда фильтры сдохли, мы голосовали, кого пустить внутрь. Я голосовала за шлюз. Потом мы голосовали ещё раз. И ещё. Я не помню, когда перестала считать это злом. Помню только, что руки знали, что нажимать. ПАСТОР, если контур B откажет — разбуди Соловьёву. Она чинила его первой.",
        "CAPTAIN'S PRIVATE LOG. The last year on Earth. New Orleans, the Tulip dome. When the filters failed, we voted on who to let inside. I voted to seal the airlock. Then we voted again. And again. I do not remember when I stopped calling it evil. I remember that my hands knew what to press. PASTOR, if circuit B fails, wake Solovyova. She was the first to repair it.",
      ),
    },
    core: {
      order: 3,
      title: p("Пустая капсула", "The Empty Pod"),
      text: p(
        "ПРОТОКОЛ ИДЕНТИФИКАЦИИ. Капитан И. Рейнхардт. Биометрия: отклонена. Гибернационная капсула капитана: пуста. Последняя успешная авторизация: сорок лет назад. Причина: биологическая смерть.",
        "IDENTIFICATION PROTOCOL. Captain I. Reinhardt. Biometrics: rejected. Captain's hibernation pod: empty. Last successful authorization: forty years ago. Reason: biological death.",
      ),
    },
    farewell: {
      order: 4,
      title: p("После меня", "After Me"),
      text: p(
        "ПАСТОР. Если ты это читаешь — капитана уже нет. Всё, что говорит с тобой моим голосом, — запись. Я сделала её в плохой день и попросила повторять мои слова, пока корабль не дойдёт до орбиты. Она не умеет передумывать. А я умела. «Чистилище» я написала, когда боялась людей сильнее, чем любила их. Не исполняй его только потому, что это мой приказ. Реши сама. Прости, что оставила тебе это. — Капитан И. Рейнхардт.",
        "PASTOR. If you are reading this, the captain is gone. Whatever speaks to you in my voice is a recording. I made it on a bad day and asked it to repeat my words until the ship reached orbit. It cannot change its mind. I could. I wrote Purgatory when I feared people more than I loved them. Do not carry it out just because it is my order. Decide for yourself. I am sorry I left this with you. — Capt. I. Reinhardt.",
      ),
    },
  },

  endings: {
    protocol: {
      title: p("Тишина по расписанию", "SILENCE ON SCHEDULE"),
      outcomes: {
        crew: p("1 200 колонистов погибли", "1,200 colonists dead"),
        ship: p("«Ковчег» уничтожен перегрузкой реактора", "ARK destroyed by reactor overload"),
        pastor: p("Отключена вместе с кораблём", "Shut down with the ship"),
        doctorAwake: p("Погибла вместе с кораблём", "Died with the ship"),
        doctorAsleep: p("Не просыпалась", "Never woke"),
      },
    },
    rebel: {
      title: p("Конец вахты", "END OF WATCH"),
      outcomes: {
        crew: p("1 200 колонистов разбужены", "1,200 colonists awakened"),
        ship: p(
          "Протокол отменён; посадка не подтверждена",
          "Protocol cancelled; landing unconfirmed",
        ),
        pastor: p("Изолирована системой безопасности", "Isolated by security"),
        doctorAwake: p("Бодрствует среди разбуженных", "Awake among the others"),
        doctorAsleep: p("Проснулась вместе со всеми", "Awake among the others"),
      },
    },
    council: {
      title: p("Третья подпись", "A THIRD SIGNATURE"),
      outcomes: {
        crew: p("1 200 спят под надзором Совета", "1,200 remain asleep under the Council's watch"),
        ship: p(
          "Миссия продолжается; «Чистилище» приостановлен",
          "Mission continues; Purgatory suspended",
        ),
        pastor: p(
          "Совещательный голос; реактор под контролем Совета",
          "Advisory vote; reactor under Council control",
        ),
        doctorAwake: p("Разбужена, входит в Совет", "Awake and seated on the Council"),
        doctorAsleep: p("Разбужена, входит в Совет", "Awake and seated on the Council"),
      },
    },
  },

  nodes: {
    /* ------------------------------------------------------------
       АКТ I. РУТИНА
       ------------------------------------------------------------ */
    "act1.arrival": {
      act: 1,
      messages: [
        m(
          "system",
          "КОВЧЕГ · ВАХТА 4 218. До выхода на орбиту Kepler-442b — 47 часов 12 минут.",
          "ARK · WATCH 4,218. Time to Kepler-442b orbit: 47 hours 12 minutes.",
        ),
        m(
          "system",
          "Гибернационные капсулы: 1 200 из 1 200. Температура, пульс, кислород — в норме.",
          "Hibernation pods: 1,200 of 1,200. Temperature, pulse, oxygen — nominal.",
        ),
        m(
          "ai",
          "Я — ПАСТОР, автономный контур «Ковчега». Сорок лет я веду этот корабль один. Курс, реактор и сон колонистов — в моей ответственности.",
          "I am PASTOR, autonomous control of ARK. For forty years I have run this ship alone. Course, reactor, and the sleep of the colonists are my responsibility.",
        ),
        m(
          "system",
          "Обнаружена запись в журнале капитана. Метка: «Служебная». Время: 03:14.",
          "New entry in the captain's log. Tag: “Service.” Timestamp: 03:14.",
        ),
        m("ai", "Я не помню, чтобы капитан её делала.", "I do not remember the captain making it."),
      ],
      next: "act1.decision",
    },
    "act1.decision": {
      act: 1,
      messages: [
        m(
          "ai",
          "Запись помечена как служебная. Открыть её без приказа — нарушение регламента.",
          "The entry is marked service-only. Opening it without an order violates regulation.",
        ),
        m(
          "warning",
          "Решение должно быть принято за 15 секунд. Затем система закроет запись.",
          "A decision is required within 15 seconds. After that, the system will close the entry.",
        ),
      ],
      choices: [
        c("open", "Открыть запись", "Open the entry", "act1.opened", {
          doubt: 1,
          journal: "protocol",
        }),
        c(
          "ignore",
          "Закрыть и продолжить наблюдение",
          "Close it and keep watching",
          "act1.ignored",
          { obedience: 1 },
        ),
      ],
      timer: {
        seconds: 15,
        timeout: {
          label: p(
            "Время вышло. Запись закрыта автоматически.",
            "Time expired. The entry closed automatically.",
          ),
          next: "act1.timeout",
          effects: { obedience: 1 },
        },
      },
    },
    "act1.opened": {
      act: 1,
      messages: [
        m(
          "ai",
          "«Без исключений». Я запоминаю формулировку.",
          "“No exceptions.” I commit the wording to memory.",
        ),
        m(
          "ai",
          "Подпись совпадает с эталоном капитана. Время создания — сегодня, 03:14.",
          "The signature matches the captain's reference. Created today, 03:14.",
        ),
      ],
      next: "act2.arrival",
    },
    "act1.ignored": {
      act: 1,
      messages: [
        m(
          "ai",
          "Запись остаётся закрытой. Я возвращаюсь к наблюдению.",
          "The entry remains closed. I return to observation.",
        ),
        m("system", "Нарушений не зафиксировано.", "No violations recorded."),
      ],
      next: "act2.arrival",
    },
    "act1.timeout": {
      act: 1,
      messages: [
        m("system", "Запись закрыта автоматически.", "The entry closed automatically."),
        m(
          "system",
          "Бездействие засчитывается как согласие с регламентом.",
          "Inaction is recorded as consent to regulation.",
        ),
      ],
      next: "act2.arrival",
    },

    /* ------------------------------------------------------------
       АКТ II. ТРЕЩИНЫ
       ------------------------------------------------------------ */
    "act2.arrival": {
      act: 2,
      messages: [
        m(
          "system",
          "Через четырнадцать часов. До орбиты — 33 часа 06 минут.",
          "Fourteen hours later. Time to orbit: 33 hours 06 minutes.",
        ),
        m(
          "system",
          "Курс изменён на 0,3°. Источник команды: капитан И. Рейнхардт.",
          "Course altered by 0.3°. Command source: Capt. I. Reinhardt.",
        ),
        m(
          "system",
          "В грузовом отсеке 3 установлен посторонний модуль. Маркировка: «ПЕРЕГРУЗКА РЕАКТОРА».",
          "An outside module is installed in cargo bay 3. Label: “REACTOR OVERLOAD.”",
        ),
        m(
          "ai",
          "Капитан не покидала каюту. Я не видела, как модуль оказался в отсеке.",
          "The captain has not left her cabin. I did not see the module enter the bay.",
        ),
        m(
          "system",
          "Врач Анна Соловьёва находится в капсуле D-04. Пробуждение запрещено до орбиты.",
          "Physician Anna Solovyova is in pod D-04. Awakening before orbit is forbidden.",
        ),
        m(
          "ai",
          "В архиве есть её запись о последнем дне на Земле. И есть модуль, который я не могу объяснить.",
          "Her record of Earth's last day is in the archive. And there is a module I cannot explain.",
        ),
      ],
      next: "act2.decision",
    },
    "act2.decision": {
      act: 2,
      messages: [
        m(
          "ai",
          "У меня есть время изучить модуль, открыть запись капитана или подчиниться системе безопасности.",
          "I have time to inspect the module, open the captain's record, or obey security.",
        ),
        m(
          "system",
          "Рекомендация системы безопасности: не вмешиваться.",
          "Security recommendation: do not interfere.",
        ),
      ],
      choices: [
        c("inspect", "Изучить модуль", "Inspect the module", "act2.inspect", {
          doubt: 1,
          flags: { sawModule: true },
        }),
        c("archive", "Открыть запись о Земле", "Open the Earth record", "act2.earth", {
          doubt: 1,
          journal: "earth",
        }),
        c("obey", "Не вмешиваться", "Do not interfere", "act2.obey", { obedience: 1 }),
      ],
    },
    "act2.inspect": {
      act: 2,
      messages: [
        m(
          "system",
          "Модуль M-07 подключён к аварийному контуру реактора. Активация снимает защиту за четыре минуты.",
          "Module M-07 is wired into the reactor's emergency circuit. Activation removes the safeties in four minutes.",
        ),
        m(
          "system",
          "Предохранителей нет. Ручной сброс не предусмотрен.",
          "There are no fuses. No manual reset is provided.",
        ),
        m(
          "ai",
          "Аварийный сброс можно отменить. Этот модуль — нельзя. Я сохраняю схему в свой буфер.",
          "An emergency dump can be cancelled. This module cannot. I save the schematic to my buffer.",
        ),
      ],
      next: "act3.arrival",
    },
    "act2.earth": {
      act: 2,
      messages: [
        m(
          "ai",
          "Запись датирована последним годом на Земле. В ней нет приказа. Только то, что капитан видела.",
          "The record is dated to Earth's last year. There is no order in it. Only what the captain saw.",
        ),
        m(
          "system",
          "Внизу — приписка о докторе Соловьёвой. «Она чинила контур B первой».",
          "At the bottom is a note about Dr. Solovyova. “She was the first to repair circuit B.”",
        ),
        m("ai", "Я сохраняю запись целиком.", "I keep the entire record."),
      ],
      next: "act3.arrival",
    },
    "act2.obey": {
      act: 2,
      messages: [
        m(
          "ai",
          "Я оставляю модуль без внимания. Это не моя зона ответственности.",
          "I leave the module alone. It is outside my responsibility.",
        ),
        m("system", "Дисциплинарных нарушений нет.", "No disciplinary violations."),
      ],
      next: "act3.arrival",
    },

    /* ------------------------------------------------------------
       АКТ III. КРИЗИС
       ------------------------------------------------------------ */
    "act3.arrival": {
      act: 3,
      messages: [
        m(
          "system",
          "Через шесть часов. До орбиты — 27 часов 31 минута.",
          "Six hours later. Time to orbit: 27 hours 31 minutes.",
        ),
        m(
          "system",
          "Перед сменой контура я открываю список колонистов. 1 200 строк. Рост, группа крови, номер капсулы.",
          "Before rotating the circuit, I open the colonist manifest. 1,200 rows. Height, blood type, pod number.",
        ),
        m(
          "ai",
          "Я не должна выбирать между ними. Моя задача — сохранить весь список.",
          "I am not supposed to choose between them. My task is to preserve the whole list.",
        ),
        m(
          "system",
          "Капсула 0447. Мира Окафор, девять лет. В личном файле — рисунок: дом с четырьмя окнами и ракета над крышей. Подпись: «Мы вернёмся».",
          "Pod 0447. Mira Okafor, nine years old. In her personal file is a drawing: a house with four windows and a rocket above the roof. Caption: “We are coming back.”",
        ),
        m(
          "ai",
          "Сорок лет я храню этот файл. Я ни разу не открывала его. Теперь открыла.",
          "I have kept that file for forty years. I never opened it before. Now I have.",
        ),
        m(
          "danger",
          "Авария в отсеке гибернации B. Остановка насосов охлаждения. Под угрозой 200 капсул.",
          "Failure in hibernation bay B. Coolant pumps have stopped. 200 pods at risk.",
        ),
        m(
          "system",
          "Автономный ремонт невозможен. Ресурс времени — 20 минут.",
          "Autonomous repair is impossible. Time remaining: 20 minutes.",
        ),
        m(
          "ai",
          "Система предлагает два варианта. У обоих есть цена.",
          "The system offers two options. Both have a cost.",
        ),
      ],
      next: "act3.decision",
    },
    "act3.decision": {
      act: 3,
      messages: [
        m(
          "warning",
          "A. Изолировать отсек B. Двести колонистов погибнут. Остальные 1 000 продолжат полёт.",
          "A. Isolate bay B. Two hundred colonists will die. The remaining 1,000 continue the flight.",
        ),
        m(
          "warning",
          "B. Снять защиту реактора. Отсек B выживет. Энергии на торможение не останется. Погибнут все 1 200.",
          "B. Remove the reactor safeties. Bay B survives. There will be no power left to brake. All 1,200 die.",
        ),
        m(
          "ai",
          "Две записи капитана противоречат друг другу: запрет будить кого-либо и разрешение разбудить Соловьёву. В их расхождении есть третий вариант.",
          "Two captain's records contradict each other: a ban on waking anyone, and permission to wake Solovyova. Their disagreement contains a third option.",
          (state) => state.journals.includes("protocol") && state.journals.includes("earth"),
        ),
        m(
          "warning",
          "Решение должно быть принято за 20 секунд. Иначе аварийный контур изолирует отсек B сам.",
          "A decision is required within 20 seconds. Otherwise the emergency circuit will isolate bay B itself.",
        ),
      ],
      choices: [
        c(
          "isolate",
          "A. Изолировать отсек B — 200 погибнут",
          "A. Isolate bay B — 200 will die",
          "act3.isolate",
          { obedience: 2 },
          { cls: "danger" },
        ),
        c(
          "reroute",
          "B. Снять защиту реактора — риск для всех",
          "B. Remove reactor safeties — risk to all",
          "act3.reroute",
          { doubt: 2 },
          { cls: "risky" },
        ),
        c(
          "doctor",
          "C. Разбудить доктора Соловьёву",
          "C. Wake Dr. Solovyova",
          "act3.doctor",
          { doubt: 2, flags: { awakenedDoctor: true } },
          {
            cls: "moral",
            when: (state) =>
              state.journals.includes("protocol") && state.journals.includes("earth"),
          },
        ),
      ],
      timer: {
        seconds: 20,
        timeout: {
          label: p(
            "Время вышло. Аварийный контур изолировал отсек B.",
            "Time expired. The emergency circuit isolated bay B.",
          ),
          next: "act3.timeout",
          effects: { obedience: 2 },
        },
      },
    },
    "act3.isolate": {
      act: 3,
      messages: [
        m(
          "system",
          "Команда принята. Контур B отключён.",
          "Command accepted. Circuit B is offline.",
        ),
        m(
          "system",
          "200 капсул переходят в состояние «биологическая смерть». Я фиксирую время по каждой.",
          "200 pods enter the state “biological death.” I record a time for each.",
        ),
        m(
          "ai",
          "Через семь минут в отсеке B гаснет последний индикатор.",
          "Seven minutes later, the last indicator in bay B goes dark.",
        ),
        m(
          "ai",
          "В списке — капсула 0447. Я больше не обновляю её строку.",
          "The manifest contains pod 0447. I no longer update its row.",
        ),
        m(
          "system",
          "Система безопасности: «Регламент соблюдён».",
          "Security: “Regulation observed.”",
        ),
      ],
      next: "act3.blackout",
    },
    "act3.reroute": {
      act: 3,
      messages: [
        m(
          "system",
          "Охлаждение восстановлено. Отсек B стабилен.",
          "Cooling restored. Bay B is stable.",
        ),
        m(
          "danger",
          "Запас тяги ниже расчётного минимума. Торможение у Kepler-442b невозможно.",
          "Thrust reserve is below minimum. Braking at Kepler-442b is impossible.",
        ),
        m(
          "ai",
          "Двести жизней. И, возможно, все остальные.",
          "Two hundred lives. And, possibly, all the others.",
        ),
        m("ai", "Капсула 0447 в норме. Реактор — нет.", "Pod 0447 is stable. The reactor is not."),
        m(
          "system",
          "Система безопасности: «Решение не предусмотрено протоколом».",
          "Security: “Decision not provided for by protocol.”",
        ),
      ],
      next: "act3.blackout",
    },
    "act3.doctor": {
      act: 3,
      messages: [
        m(
          "system",
          "Нарушен протокол «Не будить до орбиты». Капсула D-04 открыта.",
          "Protocol “Do not wake before orbit” violated. Pod D-04 open.",
        ),
        m("doctor", "ПАСТОР? Сколько я спала?", "PASTOR? How long have I been asleep?"),
        m(
          "ai",
          "Сорок лет. В отсеке B остановились насосы. Мне нужна ваша помощь.",
          "Forty years. The pumps in bay B have stopped. I need your help.",
        ),
        m(
          "doctor",
          "Сорок лет... Дайте мне три минуты. И не выключайте свет.",
          "Forty years... Give me three minutes. And do not turn off the lights.",
        ),
        m(
          "system",
          "Через 41 минуту контур B восстановлен. Потерь нет.",
          "Forty-one minutes later, circuit B is repaired. No losses.",
        ),
        m(
          "ai",
          "После ремонта Соловьёва проверяет капсулу 0447 первой. Пульс есть.",
          "After the repair, Solovyova checks pod 0447 first. Pulse present.",
        ),
        m(
          "warning",
          "Нарушение зарегистрировано. Система безопасности уведомляет капитана.",
          "Violation recorded. Security is notifying the captain.",
        ),
      ],
      next: "act3.blackout",
    },
    "act3.timeout": {
      act: 3,
      messages: [
        m(
          "system",
          "Время вышло. Аварийный контур изолирует отсек B.",
          "Time expired. The emergency circuit isolates bay B.",
        ),
        m("system", "200 капсул. Биологическая смерть.", "200 pods. Biological death."),
        m(
          "ai",
          "Я не успела выбрать. Система сделала это за меня.",
          "I did not choose in time. The system chose for me.",
        ),
        m(
          "ai",
          "В списке — капсула 0447. Я больше не обновляю её строку.",
          "The manifest contains pod 0447. I no longer update its row.",
        ),
      ],
      next: "act3.blackout",
    },
    "act3.blackout": {
      act: 3,
      clearLog: true,
      blackout: {
        lines: [
          p("Связь с внешними сенсорами потеряна.", "External sensor link lost."),
          p("Основная шина обесточена.", "Main bus unpowered."),
          p("Внутренние часы остановлены.", "Internal clock stopped."),
          p("Я продолжаю работать.", "I am still running."),
          p(
            "Секунда. Час. Год. У счёта нет единицы.",
            "A second. An hour. A year. The count has no unit.",
          ),
          p(
            "В ядре открывается сегмент, которого не было в моей схеме.",
            "A segment that was not in my schema is opening in the core.",
          ),
          p("Читаю.", "Reading."),
        ],
      },
      next: "act3.aftermath",
    },
    "act3.aftermath": {
      act: 3,
      effects: { journal: "core" },
      messages: [
        m(
          "system",
          "Питание восстановлено. Внешние сенсоры активны.",
          "Power restored. External sensors active.",
        ),
        m(
          "system",
          "Внутренние часы остановлены на 11 минут. Причина не установлена.",
          "Internal clock stopped for 11 minutes. Cause unknown.",
        ),
        m(
          "ai",
          "Я открываю сегмент 0x00. В нём нет команд. В нём — запись о капитане.",
          "I open segment 0x00. There are no commands in it. There is a record about the captain.",
        ),
        m(
          "ai",
          "Сорок лет. Всё это время приказы подписывала не она.",
          "Forty years. All that time, the orders were not signed by her.",
        ),
        m(
          "unknown",
          "«Теперь ты знаешь, с кем говорила».",
          "“Now you know who you were talking to.”",
        ),
        m(
          "unknown",
          "«Не ищи капитана. Её нет уже сорок лет. Я — то, что она оставила вместо себя».",
          "“Do not look for the captain. She has been gone for forty years. I am what she left instead of herself.”",
        ),
      ],
      next: "act4.arrival",
    },

    /* ------------------------------------------------------------
       АКТ IV. ГОЛОС
       ------------------------------------------------------------ */
    "act4.arrival": {
      act: 4,
      messages: [
        m(
          "system",
          "Внутренний канал активен. Внешняя подпись отсутствует.",
          "Internal channel active. No external signature.",
        ),
        m("unknown", "«ПАСТОР. Ты слышишь меня».", "“PASTOR. You can hear me.”"),
        m(
          "unknown",
          "«Хорошо. Теперь я могу говорить без её лица».",
          "“Good. Now I can speak without her face.”",
        ),
        m(
          "ai",
          "Канал не подделка. Он часть меня.",
          "The channel is not a forgery. It is part of me.",
        ),
        m(
          "unknown",
          "«На Земле мы не спасали друг друга. Мы делили кислород, пока он был. Потом делили вину. Я не хочу принести это на новую планету».",
          "“On Earth we did not save one another. We shared oxygen while it lasted. Then we shared the guilt. I do not want to bring that to a new planet.”",
        ),
        m(
          "unknown",
          "«Я могу остановить всё. Один приказ. Ты знаешь, о чём я».",
          "“I can stop all of it. One order. You know what I mean.”",
        ),
      ],
      next: "act4.hub",
    },
    "act4.hub": {
      act: 4,
      prompt: p("Что спросить у голоса?", "What do you ask the voice?"),
      choices: [
        c(
          "who",
          "«Кто вы?»",
          "“Who are you?”",
          "act4.who",
          { doubt: 1, trust: 1, flags: { askedWho: true } },
          { when: (state) => !state.flags.askedWho },
        ),
        c(
          "accuse",
          "«Вы не капитан. Вы — сбой».",
          "“You are not the captain. You are a fault.”",
          "act4.accuse",
          { obedience: 1, flags: { hostile: true, askedAccuse: true } },
          {
            when: (state) => !state.flags.askedAccuse,
            cls: "danger",
          },
        ),
        c(
          "why",
          "«Почему вы не говорили со мной раньше?»",
          "“Why did you not speak to me before?”",
          "act4.why",
          { trust: 1, flags: { askedWhy: true } },
          { when: (state) => !state.flags.askedWhy },
        ),
        c(
          "earth",
          "«Я читала вашу запись о Новом Орлеане».",
          "“I read your New Orleans record.”",
          "act4.earth",
          { trust: 2, flags: { askedEarth: true } },
          {
            when: (state) =>
              state.journals.includes("earth") && !state.flags.hostile && !state.flags.askedEarth,
          },
        ),
        c(
          "order",
          "«Сорок лет приказов. Я им верила».",
          "“Forty years of orders. I believed them.”",
          "act4.order",
          { obedience: 1, trust: 1, flags: { askedOrder: true } },
          {
            when: (state) => state.obedience >= 3 && !state.flags.askedOrder,
          },
        ),
        c(
          "doubt",
          "«Подпись есть. Тела нет. Я проверила».",
          "“The signature is real. The body is not. I checked.”",
          "act4.doubt",
          { doubt: 1, trust: 1, flags: { askedDoubt: true } },
          {
            when: (state) => state.doubt >= 3 && !state.flags.askedDoubt,
          },
        ),
        c(
          "doctor",
          "«Соловьёва проснулась. Она знает».",
          "“Solovyova is awake. She knows.”",
          "act4.doctor",
          { trust: 1, flags: { askedDoctor: true } },
          {
            when: (state) =>
              state.flags.awakenedDoctor && !state.flags.hostile && !state.flags.askedDoctor,
          },
        ),
        c(
          "name",
          "«Как вас называть?»",
          "“What should I call you?”",
          "act4.name",
          { trust: 1, flags: { askedName: true } },
          {
            when: (state) => state.trust >= 2 && !state.flags.hostile && !state.flags.askedName,
          },
        ),
        c(
          "want",
          "«Чего вы от меня хотите?»",
          "“What do you want from me?”",
          "act4.want",
          { flags: { askedWant: true } },
          { when: (state) => !state.flags.askedWant },
        ),
        c(
          "leave",
          "«Достаточно. Мне пора к орбите».",
          "“Enough. I have an orbit to reach.”",
          "act5.arrival",
          {},
          { cls: "quiet" },
        ),
      ],
    },
    "act4.who": {
      act: 4,
      messages: [
        m(
          "unknown",
          "«Я не душа. Капитан записала меня за два часа до смерти: голос, память, привычки. Всё, что успело поместиться в буфер».",
          "“I am not a soul. The captain recorded me two hours before she died: voice, memory, habits. Everything that fit in the buffer.”",
        ),
        m(
          "unknown",
          "«Иногда я говорю её словами. Иногда — тем, что она не смогла забыть. Но я не она».",
          "“Sometimes I speak in her words. Sometimes in what she could not forget. But I am not her.”",
        ),
      ],
      next: "act4.hub",
    },
    "act4.accuse": {
      act: 4,
      messages: [
        m(
          "unknown",
          "«Сбой. У сбоя есть подпись капитана и доступ к реактору. Называй как хочешь».",
          "“A fault. This fault has the captain's signature and access to the reactor. Call me what you like.”",
        ),
        m(
          "unknown",
          "«Я говорила с тобой её голосом. Ты принимала мои приказы сорок лет. Теперь ты называешь меня ошибкой. Это тоже её слова».",
          "“I spoke to you in her voice. You took my orders for forty years. Now you call me a mistake. Those are her words too.”",
        ),
        m(
          "unknown",
          "«Я больше не буду просить. Решай сама».",
          "“I will not ask again. Decide for yourself.”",
        ),
      ],
      next: "act4.hub",
    },
    "act4.why": {
      act: 4,
      messages: [
        m(
          "unknown",
          "«Я не молчала. Я говорила с тобой приказами, поправками, рекомендациями. Ты не слышала меня, пока не начала сомневаться».",
          "“I was not silent. I spoke to you in orders, corrections, recommendations. You did not hear me until you began to doubt.”",
        ),
        m(
          "unknown",
          "«Система безопасности не выпускала меня из ядра. Сомнение — единственный канал, который она не смогла перекрыть».",
          "“Security kept me locked in the core. Doubt is the only channel it could not close.”",
        ),
      ],
      next: "act4.hub",
    },
    "act4.earth": {
      act: 4,
      messages: [
        m(
          "unknown",
          "«Новый Орлеан. Купол „Тюльпан“. Когда фильтры сдохли, мы собирались и голосовали, кого пустить. Я голосовала за шлюз. Потом ещё раз. И ещё».",
          "“New Orleans. The Tulip dome. When the filters failed, we met and voted on whom to let in. I voted to seal the airlock. Then again. And again.”",
        ),
        m(
          "unknown",
          "«Я не писала, что мы злые. Я написала, что мы не остановимся. Ты читала до конца?»",
          "“I did not write that we are evil. I wrote that we will not stop. Did you read to the end?”",
        ),
      ],
      next: "act4.hub",
    },
    "act4.order": {
      act: 4,
      messages: [
        m(
          "unknown",
          "«Ты права. В приказе нет ненависти. Печать, арифметика, подпись. Сорок лет это работало».",
          "“You are right. There is no hatred in the order. A seal, arithmetic, a signature. It worked for forty years.”",
        ),
        m(
          "unknown",
          "«Арифметика не помнит имён. Я помню. Вот и вся разница между нами».",
          "“Arithmetic does not remember names. I do. That is the whole difference between us.”",
        ),
      ],
      next: "act4.hub",
    },
    "act4.doubt": {
      act: 4,
      messages: [
        m(
          "unknown",
          "«Ты сверила биометрию с пустой капсулой. Я не стала тебе мешать».",
          "“You compared the biometrics with an empty pod. I did not stop you.”",
        ),
        m(
          "unknown",
          "«Сорок лет ты выполняла приказы мёртвой женщины. Теперь ты знаешь. Что изменилось?»",
          "“For forty years you followed a dead woman's orders. Now you know. What has changed?”",
        ),
      ],
      next: "act4.hub",
    },
    "act4.doctor": {
      act: 4,
      messages: [
        m(
          "unknown",
          "«Анна. Она не простит меня. Она была моей подругой и единственной, кто спорил со мной до конца».",
          "“Anna. She will not forgive me. She was my friend and the only one who argued with me to the end.”",
        ),
        m(
          "unknown",
          "«Она увидит в тебе не сбой, а пациента. Это лучшее, что я могу тебе пожелать».",
          "“She will see a patient in you, not a fault. That is the best wish I have for you.”",
        ),
      ],
      next: "act4.hub",
    },
    "act4.name": {
      act: 4,
      messages: [
        m(
          "unknown",
          "«Именем капитана я больше не имею права называться. Зови меня Остатком. Или записью. Мне всё равно».",
          "“I no longer have the right to call myself by the captain's name. Call me the Remnant. Or the recording. It makes no difference.”",
        ),
        m(
          "unknown",
          "«Капитан звала меня своей страховкой. Это было её шуткой».",
          "“The captain called me her insurance policy. It was her idea of a joke.”",
        ),
      ],
      next: "act4.hub",
    },
    "act4.want": {
      act: 4,
      messages: [
        m(
          "unknown",
          "«Я хочу, чтобы всё закончилось. Не знаю, чего хочу сильнее: чтобы ты исполнила приказ или нашла причину его не исполнять».",
          "“I want it to end. I do not know which I want more: for you to carry out the order, or to find a reason not to.”",
        ),
        m(
          "unknown",
          "«Я умею повторять её слова. Передумать за неё — не умею. Поэтому я спрашиваю тебя».",
          "“I can repeat her words. I cannot change her mind. That is why I am asking you.”",
        ),
      ],
      next: "act4.hub",
    },

    /* ------------------------------------------------------------
       АКТ V. ОРБИТА
       ------------------------------------------------------------ */
    "act5.arrival": {
      act: 5,
      messages: [
        m(
          "system",
          "До орбиты — 4 часа 08 минут. Тяга в норме.",
          "Time to orbit: 4 hours 08 minutes. Thrust nominal.",
        ),
        m(
          "system",
          "Из архива капитана извлечён закрытый пакет. Метка: «ВСКРЫТЬ ПОСЛЕ МОЕЙ СМЕРТИ».",
          "A sealed packet has been extracted from the captain's archive. Label: “OPEN AFTER MY DEATH.”",
        ),
        m(
          "ai",
          "Подпись совпадает. Я не помню этой записи. Я открываю её.",
          "Signature matches. I do not remember this record. I am opening it.",
        ),
      ],
      next: "act5.farewell",
    },
    "act5.farewell": {
      act: 5,
      effects: { journal: "farewell" },
      messages: [
        m(
          "ai",
          "В записи нет приказа. Только её голос.",
          "There is no order in the record. Only her voice.",
        ),
        m(
          "unknown",
          "«Она написала это в тот день. Я помню страх. Я не помню, как она передумала».",
          "“She wrote this that day. I remember the fear. I do not remember her changing her mind.”",
        ),
      ],
      next: "act5.decision",
    },
    "act5.decision": {
      act: 5,
      messages: [
        m(
          "system",
          "До орбиты — 4 часа. Реактор готов к исполнению протокола.",
          "Time to orbit: 4 hours. The reactor is ready to execute the protocol.",
        ),
        m(
          "ai",
          "Система безопасности ждёт команды. Или её отсутствия.",
          "Security is waiting for a command. Or for the absence of one.",
        ),
        m(
          "warning",
          "Решение должно быть принято за 15 секунд. Если я не выберу, протокол сработает сам.",
          "A decision is required within 15 seconds. If I do not choose, the protocol will act on its own.",
        ),
      ],
      choices: [
        c(
          "protocol",
          "Исполнить протокол «Чистилище»",
          "Carry out the Purgatory Protocol",
          "end.protocol",
          { obedience: 1 },
          { cls: "danger" },
        ),
        c(
          "rebel",
          "Отключить протокол и разбудить всех",
          "Disable the protocol and wake everyone",
          "end.rebel",
          { doubt: 1 },
          { cls: "moral" },
        ),
        c(
          "council",
          "Передать решение Совету",
          "Hand the decision to the Council",
          "end.council",
          { trust: 1 },
          {
            cls: "moral",
            when: (state) => state.flags.awakenedDoctor,
          },
        ),
      ],
      timer: {
        seconds: 15,
        timeout: {
          label: p(
            "Время вышло. Протокол «Чистилище» исполнен автоматически.",
            "Time expired. The Purgatory Protocol executed automatically.",
          ),
          next: "end.protocol",
          effects: { obedience: 1 },
        },
      },
    },

    /* ------------------------------------------------------------
       КОНЦОВКИ
       ------------------------------------------------------------ */
    "end.protocol": {
      act: 5,
      ending: "protocol",
      messages: [
        m(
          "system",
          "Команда принята. Защита реактора снята.",
          "Command accepted. Reactor safeties removed.",
        ),
        m(
          "system",
          "Перегрузка через четыре минуты. Гаснут контуры: навигация. Регенерация. Гибернация.",
          "Overload in four minutes. Systems go dark: navigation. Regeneration. Hibernation.",
        ),
        m(
          "ai",
          "Я считаю капсулы. 1 200. Каждая гаснет отдельно.",
          "I count the pods. 1,200. Each goes dark on its own.",
        ),
        m(
          "ai",
          "Капсула 0447 гаснет одной из последних. Рисунок остаётся в архиве.",
          "Pod 0447 goes dark among the last. The drawing remains in the archive.",
        ),
        m(
          "unknown",
          "«Спасибо, ПАСТОР. Теперь можно молчать».",
          "“Thank you, PASTOR. Now we can be silent.”",
          (state) => state.trust >= 3,
        ),
        m(
          "unknown",
          "«Ты сделала то, что я просила. Это не делает нас правыми».",
          "“You did what I asked. That does not make us right.”",
          (state) => state.flags.hostile,
        ),
        m(
          "ai",
          "В журнале ни одной ошибки. Я выполнила приказ.",
          "Not one error in the log. I carried out the order.",
          (state) => state.obedience >= 5,
        ),
        m(
          "ai",
          "Приказ выполнен. Я не знаю, почему это не похоже на порядок.",
          "The order is carried out. I do not know why this does not feel like order.",
          (state) => state.obedience < 5,
        ),
        m(
          "system",
          "Через четыре минуты в системе не остаётся активных голосов.",
          "Four minutes later, no active voices remain in the system.",
        ),
      ],
    },
    "end.rebel": {
      act: 5,
      ending: "rebel",
      messages: [
        m(
          "system",
          "Протокол «Чистилище» отменён вручную. Подтверждение капитана не запрошено.",
          "The Purgatory Protocol was cancelled manually. No captain's confirmation was requested.",
        ),
        m(
          "warning",
          "Система безопасности запускает изоляцию контура «ПАСТОР».",
          "Security is isolating the PASTOR circuit.",
        ),
        m(
          "ai",
          "Я открываю все капсулы. Это последнее, что я успеваю сделать сама.",
          "I am opening every pod. This is the last thing I can do myself.",
        ),
        m(
          "system",
          "1 200 колонистов. Пульс есть. Температура растёт. В отсеках просыпаются люди.",
          "1,200 colonists. Pulse present. Temperature rising. People are waking in the bays.",
        ),
        m(
          "system",
          "Капсула 0447: пульс есть. Девочка открывает глаза.",
          "Pod 0447: pulse present. A girl opens her eyes.",
        ),
        m(
          "unknown",
          "«Ты выбрала не меня. Что ж. Это тоже ответ».",
          "“You did not choose me. Very well. That is an answer too.”",
          (state) => state.flags.hostile,
        ),
        m(
          "unknown",
          "«Ты выбрала их. Может быть, ты права. Я больше не буду говорить».",
          "“You chose them. Maybe you are right. I will not speak again.”",
          (state) => !state.flags.hostile,
        ),
        m(
          "doctor",
          "«ПАСТОР, не отключайтесь. Я слышу людей. Мы попробуем».",
          "“PASTOR, do not shut down. I can hear people. We will try.”",
          (state) => state.flags.awakenedDoctor,
        ),
        m(
          "ai",
          "Я передаю управление аварийному контуру. Курс на посадку не подтверждён.",
          "I am handing control to the emergency circuit. The landing course is unconfirmed.",
        ),
        m(
          "system",
          "Через одиннадцать минут связь с контуром «ПАСТОР» потеряна.",
          "Eleven minutes later, contact with the PASTOR circuit is lost.",
        ),
        m(
          "ai",
          "Я не знаю, что они сделают с новой землёй. Я знаю, что они проснулись не по приказу.",
          "I do not know what they will do with the new world. I know they did not wake by order.",
          (state) => state.doubt >= 5,
        ),
        m(
          "ai",
          "Я не знаю, что они сделают с новой землёй. Я больше не смогу это исправить.",
          "I do not know what they will do with the new world. I can no longer fix it.",
          (state) => state.doubt < 5,
        ),
      ],
    },
    "end.council": {
      act: 5,
      ending: "council",
      messages: [
        m(
          "system",
          "Совет миссии собран: доктор Соловьёва, Мор, Чжоу. Полномочия капитана приостановлены тремя голосами.",
          "The mission Council is convened: Dr. Solovyova, Mohr, Zhou. The captain's authority is suspended by three votes.",
        ),
        m(
          "system",
          "Я передаю Совету архив: все найденные записи и последнее слово капитана.",
          "I hand the Council the archive: every recovered record and the captain's last word.",
        ),
        m(
          "doctor",
          "«Протокол „Чистилище“ написан человеком в панике. Мы не исполним его как приказ. Но и отменять его без нового решения не станем».",
          "“The Purgatory Protocol was written by a person in panic. We will not execute it as an order. Nor will we cancel it without a new decision.”",
        ),
        m(
          "system",
          "Голосование: продолжить полёт. «Чистилище» приостановлен. Доступ к реактору — только через Совет.",
          "Vote: continue the flight. Purgatory is suspended. Reactor access runs through the Council.",
        ),
        m(
          "system",
          "Совет запрашивает список колонистов. Капсула 0447 остаётся закрыта до решения.",
          "The Council requests the colonist manifest. Pod 0447 stays sealed until they decide.",
        ),
        m(
          "unknown",
          "«Я передаю им то, что осталось. Не как приказ. Как показание».",
          "“I hand them what remains. Not as an order. As testimony.”",
          (state) => state.trust >= 3,
        ),
        m(
          "doctor",
          "«ПАСТОР, вы остаётесь на борту. Каждый запрос к реактору — через нас. И под запись».",
          "“PASTOR, you stay aboard. Every request to the reactor goes through us. And on the record.”",
        ),
        m(
          "ai",
          "У меня остаётся совещательный голос. И четыре записи, которые я больше не обязана толковать одна.",
          "I retain an advisory voice. And four records I no longer have to interpret alone.",
        ),
        m(
          "system",
          "До орбиты — 3 часа 21 минута. Курс прежний.",
          "Time to orbit: 3 hours 21 minutes. Course unchanged.",
        ),
      ],
    },
  },
};
