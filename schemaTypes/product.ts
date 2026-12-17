import {defineType, defineField} from 'sanity'
import FeatureWithValueInput from '../components/FeatureValueInput'

export default defineType({
  name: 'product',
  title: 'Книги',
  type: 'document',
  fields: [
    defineField({
      name: 'category',
      title: 'Категорія',
      type: 'reference',
      to: [{type: 'category'}],
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'genres',
      title: 'Жанри',
      description:
        'Визначає жанр у хлібних крихтах, вкладку в каталозі, автоматичні рекомендації та категорію товару у Google Merchant. Перший жанр у списку вважається основним.',
      type: 'array',
      of: [
        {
          type: 'reference',
          to: [{type: 'genre'}],
        },
      ],
      validation: (Rule) => Rule.unique(),
    }),
    defineField({
      name: 'manualRecommendations',
      title: 'Рекомендовані товари (вручну)',
      description:
        'Товари, що показуватимуться як рекомендовані для цієї книги (на сторінці товару та в кошику), з пріоритетом над автоматичними рекомендаціями за жанром.',
      type: 'array',
      of: [
        {
          type: 'reference',
          to: [{type: 'product'}],
          // Weak on purpose: a curated pick is a merchandising hint, not a
          // dependency. A strong reference would make Sanity refuse to
          // unpublish or delete any product that some other product happens to
          // recommend, and there is no reverse view to find those referrers.
          // The storefront already drops picks that no longer resolve.
          weak: true,
          options: {
            // Keep the product being edited out of its own picker. The id is
            // compared in both its published and draft form, since either may
            // be what the reference would resolve to.
            filter: ({document}) => {
              const id = document?._id?.replace(/^drafts\./, '') ?? ''
              return {
                filter: '_id != $id && _id != $draftId',
                params: {id, draftId: `drafts.${id}`},
              }
            },
          },
        },
      ],
      validation: (Rule) =>
        Rule.unique().custom((refs, context) => {
          const id = context.document?._id?.replace(/^drafts\./, '')
          const hasSelfReference = ((refs ?? []) as Array<{_ref?: string}>).some(
            (ref) => ref._ref?.replace(/^drafts\./, '') === id
          )
          return hasSelfReference ? 'Товар не може бути рекомендованим сам для себе' : true
        }),
    }),
    defineField({
      name: 'title',
      title: 'Назва книги',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'author',
      title: 'Автор',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: {
        source: 'title',
        maxLength: 96,
      },
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'price',
      title: 'Повна ціна',
      type: 'number',
      validation: (Rule) => Rule.required().min(0),
    }),
    defineField({
      name: 'discountPrice',
      title: 'Ціна зі знижкою',
      type: 'number',
      description:
        'Залиште порожнім, якщо знижки немає. Дати нижче визначають, коли вона вмикається і вимикається.',
      validation: (Rule) =>
        Rule.greaterThan(0).custom((discountPrice, context) => {
          const p = context.parent as any
          if (typeof discountPrice !== 'number') return true
          if (typeof p?.price !== 'number') return true
          if (discountPrice >= p.price) {
            return 'Ціна зі знижкою має бути меншою за повну ціну'
          }
          return true
        }),
    }),
    defineField({
      name: 'discountDateFrom',
      title: 'Знижка діє з',
      type: 'date',
      description: 'Порожнє поле означає, що знижка вже діє.',
      options: {
        dateFormat: 'YYYY-MM-DD',
      },
      // Only hidden while empty: hiding does not clear a value, and a leftover
      // date from an old sale would otherwise silently cancel the next one.
      hidden: ({parent, value}: {parent: any; value?: string}) =>
        !value && typeof parent?.discountPrice !== 'number',
    }),
    defineField({
      name: 'discountDateTo',
      title: 'Знижка діє до',
      type: 'date',
      description:
        'Включно — знижка працює весь цей день. Порожнє поле означає, що знижка безстрокова.',
      options: {
        dateFormat: 'YYYY-MM-DD',
      },
      // Only hidden while empty: hiding does not clear a value, and a leftover
      // date from an old sale would otherwise silently cancel the next one.
      hidden: ({parent, value}: {parent: any; value?: string}) =>
        !value && typeof parent?.discountPrice !== 'number',
      validation: (Rule) =>
        Rule.custom((dateTo, context) => {
          const p = context.parent as any
          if (!dateTo || !p?.discountDateFrom) return true
          if (dateTo < p.discountDateFrom) {
            return 'Дата закінчення не може бути раніше за дату початку'
          }
          return true
        }),
    }),
    defineField({
      name: 'description',
      title: 'Опис',
      type: 'string',
    }),
    defineField({
      name: 'gallery',
      title: 'Галерея зображень',
      type: 'array',
      of: [{type: 'image', options: {hotspot: true}}],
      validation: (Rule) => Rule.min(1).required(),
    }),
    defineField({
      name: 'bookScreens',
      title: 'Скріншоти книги',
      type: 'array',
      of: [{type: 'image', options: {hotspot: true}}],
    }),
    defineField({
      name: 'bonusChapterScreens',
      title: 'Бонусний розділ (скріншоти)',
      description:
        'Необовʼязково. Якщо заповнено - на сторінці книги зʼявиться кнопка "Читати бонусний розділ".',
      type: 'array',
      of: [{type: 'image', options: {hotspot: true}}],
    }),
    defineField({
      name: 'reviews',
      title: 'Відгуки',
      type: 'array',
      of: [{type: 'review'}],
    }),
    defineField({
      name: 'status',
      title: 'Статус товару',
      type: 'string',
      options: {
        list: [
          {title: 'В наявності', value: 'inStock'},
          {title: 'Передзамовлення', value: 'preOrder'},
        ],
        layout: 'radio',
      },
      initialValue: 'inStock',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'preOrderShippingDate',
      title: 'Дата відправки (для передзамовлення)',
      type: 'date',
      options: {
        dateFormat: 'YYYY-MM-DD',
      },
      hidden: ({parent}: {parent: any}) => parent?.status !== 'preOrder',
      validation: (Rule) =>
        Rule.custom((date, context) => {
          const p = context.parent as any
          if (p?.status === 'preOrder' && !date) {
            return 'Вкажіть дату відправки для передзамовлення'
          }
          return true
        }),
    }),
    defineField({
      name: 'sku',
      title: 'Код товару (SKU)',
      type: 'string',
      validation: (Rule) => Rule.required(),
    }),
    defineField({
      name: 'features',
      title: 'Характеристики',
      type: 'array',
      of: [
        defineField({
          name: 'featureWithValue',
          title: 'Характеристика з значенням',
          type: 'object',
          components: {
            input: FeatureWithValueInput,
          },
          fields: [
            defineField({
              name: 'feature',
              title: 'Характеристика',
              type: 'reference',
              to: [{type: 'feature'}],
              description: 'Оберіть характеристику зі списку',
              validation: (Rule) => Rule.required(),
            }),
            defineField({
              name: 'value',
              title: 'Значення',
              type: 'string',
              description: 'Введіть значення або оберіть зі списку (залежно від характеристики)',
              validation: (Rule) => Rule.required(),
            }),
          ],
          preview: {
            select: {
              title: 'feature.name',
              subtitle: 'value',
            },
          },
        }),
      ],
    }),
    defineField({
      name: 'isBestseller',
      title: 'Хіт продажу',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'isNew',
      title: 'Новинка',
      type: 'boolean',
      initialValue: false,
    }),
    defineField({
      name: 'isNationalCashback',
      title: 'Національний кешбек',
      description: 'Книжка доступна для оплати програмами «ЄКнига» (Дія.Картка), «Національний кешбек» та «ЄПідтримка»',
      type: 'boolean',
      initialValue: false,
    }),
  ],
  preview: {
    select: {
      title: 'title',
      media: 'gallery.0',
      price: 'price',
      discountPrice: 'discountPrice',
      discountDateFrom: 'discountDateFrom',
      discountDateTo: 'discountDateTo',
    },
    prepare({title, media, price, discountPrice, discountDateFrom, discountDateTo}) {
      const parts = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Europe/Kyiv',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(new Date())
      const part = (type: string) => parts.find((p) => p.type === type)?.value
      const today = `${part('year')}-${part('month')}-${part('day')}`
      const short = (date: string) => {
        const [, month, day] = date.split('-')
        return `${day}.${month}`
      }

      const fullPrice = typeof price === 'number' ? `${price} грн` : 'ціну не вказано'

      if (typeof discountPrice !== 'number') {
        return {title, media, subtitle: fullPrice}
      }

      const sale =
        typeof price === 'number'
          ? `${discountPrice} грн (замість ${price} грн)`
          : `${discountPrice} грн`

      if (discountDateFrom && discountDateFrom > today) {
        return {title, media, subtitle: `Акція запланована з ${short(discountDateFrom)} — ${sale}`}
      }
      if (discountDateTo && discountDateTo < today) {
        return {title, media, subtitle: `Акція завершилась ${short(discountDateTo)} — ${fullPrice}`}
      }
      return {
        title,
        media,
        subtitle: discountDateTo
          ? `Акція активна до ${short(discountDateTo)} — ${sale}`
          : `Акція активна — ${sale}`,
      }
    },
  },
})
