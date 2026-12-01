import { expect, test } from '@playwright/test';

test.describe('Fluxos públicos e autenticação (smoke responsivo)', () => {
  test('landing exibe os três planos comerciais com valores exatos em mobile e desktop', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');

    await expect(page.getByText('Cardápio Digital', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('R$ 19,90/mês')).toBeVisible();
    await expect(page.getByText('R$ 39,90/mês')).toBeVisible();
    await expect(page.getByText('R$ 49,90/mês')).toBeVisible();
  });

  test('rotas de login do estabelecimento e do operador carregam acessíveis por teclado', async ({
    page,
  }) => {
    await page.goto('/login');
    await expect(page.getByRole('heading', { name: 'Painel do Estabelecimento' })).toBeVisible();

    await page.goto('/platform/login');
    await expect(page.getByRole('heading', { name: 'Console do Operador' })).toBeVisible();
  });

  test('cardápio público renderiza sem login com oferta, adicionais e zero carrinho/checkout', async ({
    page,
  }) => {
    await page.route('**/rest/v1/rpc/get_public_menu', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          status: 'ok',
          evaluated_at: '2026-11-23T22:00:00Z',
          store: {
            id: 'store-demo',
            name: 'Adega Horizonte',
            slug: 'adega-horizonte',
            business_type: 'Adega & Empório',
            description: 'Rótulos selecionados',
            logo_path: null,
            primary_color: '#0f766e',
            public_phone: '(11) 99999-0000',
            public_address: 'Av. Paulista, 1000',
            timezone: 'America/Sao_Paulo',
          },
          features: {
            digital_menu: true,
            qr_code: true,
            scheduled_promotions: true,
          },
          active_promotions: [
            {
              promotion_id: 'promo-1',
              name: 'Segunda Especial',
              description: 'Oferta da semana',
              schedule_type: 'weekly',
              ends_at: null,
              end_time: '22:00:00',
            },
          ],
          categories: [
            {
              id: 'cat-1',
              name: 'Combos',
              description: null,
              sort_order: 1,
              products: [
                {
                  id: 'prod-1',
                  category_id: 'cat-1',
                  name: 'Combo de cerveja',
                  description: '4 long necks',
                  price: 40,
                  image_path: null,
                  is_available: true,
                  is_featured: true,
                  sort_order: 1,
                  promotion: {
                    promotion_id: 'promo-1',
                    name: 'Segunda Especial',
                    description: null,
                    discount_type: 'fixed_price',
                    discount_value: 34.9,
                    original_price: 40,
                    promotional_price: 34.9,
                    schedule_type: 'weekly',
                  },
                  option_groups: [
                    {
                      id: 'grp-1',
                      name: 'Escolha o acompanhamento',
                      description: null,
                      is_required: false,
                      min_selection: 0,
                      max_selection: 2,
                      sort_order: 1,
                      options: [
                        {
                          id: 'opt-1',
                          name: 'Amendoim',
                          description: null,
                          extra_price: 5,
                          sort_order: 1,
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        }),
      });
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/m/adega-horizonte');

    await expect(page.getByRole('heading', { name: 'Adega Horizonte' })).toBeVisible();
    await expect(page.getByText('Ofertas vigentes agora')).toBeVisible();
    await expect(page.getByText('Combo de cerveja')).toBeVisible();
    await expect(page.getByText(/carrinho/i)).toHaveCount(0);
    await expect(page.getByText(/checkout/i)).toHaveCount(0);

    await page.getByText('Combo de cerveja').click();
    await expect(page.getByText('Escolha o acompanhamento')).toBeVisible();
    await expect(page.getByText('Amendoim')).toBeVisible();
  });

  test('cardápio e modal de produto não sofrem estouro horizontal em viewports mobile estreitos', async ({
    page,
  }) => {
    const viewports = [
      { width: 320, height: 568 },
      { width: 360, height: 780 },
      { width: 390, height: 844 },
    ];

    for (const vp of viewports) {
      await page.unroute('**/rest/v1/rpc/get_public_menu');
      await page.route('**/rest/v1/rpc/get_public_menu', async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            status: 'ok',
            evaluated_at: '2026-12-01T20:00:00Z',
            store: {
              id: 'store-jota',
              name: 'Adega do Jota',
              slug: 'adega-do-jota',
              business_type: 'Adega & Tabacaria',
              description:
                'LAPA!!!! Trazemos as melhores opções de bebidas, combos, narguilés, e uma boa variedade de comidas! Faça seu pedido no caixa.',
              logo_path: null,
              primary_color: '#cc8914',
              public_phone: '(31) 98298-3073',
              public_address: 'R. Horizonte, 88 - Centro, São José da Lapa - MG, 33350-000',
              timezone: 'America/Sao_Paulo',
            },
            features: {
              digital_menu: true,
              qr_code: true,
              basic_promotions: true,
              scheduled_promotions: true,
            },
            active_promotions: [],
            highlighted_products: [
              {
                product_id: 'prod-gin',
                name: "Combo Gin Rock's",
                original_price: 90,
                promotional_price: 82.9,
                image_path: '/catalog/adega-do-jota/combo-gin.jpg',
              },
              {
                product_id: 'prod-batata',
                name: 'Porção de Batata c/ Cheddar e Bacon (Grande)',
                original_price: 39.9,
                promotional_price: 34.9,
                image_path: '/catalog/adega-do-jota/batata-cheddar-bacon.jpg',
              },
              {
                product_id: 'prod-whisky',
                name: 'Combo Whisky Red Label',
                original_price: 135,
                promotional_price: 124.9,
                image_path: '/catalog/adega-do-jota/combo-whisky.jpg',
              },
            ],
            bundles: [],
            categories: [
              {
                id: 'cat-drinks',
                name: 'Drinks em Lata & Ice',
                description: 'Prontos e gelados para qualquer momento',
                sort_order: 1,
                products: [
                  {
                    id: 'prod-skol-beats',
                    category_id: 'cat-drinks',
                    name: 'Skol Beats Lata 269ml',
                    description: 'Drink pronto gelado em lata 269ml nos sabores clássicos.',
                    price: 10,
                    image_path: '/catalog/adega-do-jota/drinks-lata.jpg',
                    is_available: true,
                    is_featured: false,
                    sort_order: 1,
                    variant_label: 'Sabores',
                    variants: [
                      { id: 'v-1', name: 'Senses', is_available: true, sort_order: 1 },
                      {
                        id: 'v-2',
                        name: 'GT (Gin & Tônica)',
                        is_available: true,
                        sort_order: 2,
                      },
                      { id: 'v-3', name: 'Red Mix', is_available: true, sort_order: 3 },
                      { id: 'v-4', name: '150 BPM', is_available: false, sort_order: 4 },
                    ],
                    promotion: null,
                    option_groups: [],
                  },
                ],
              },
              {
                id: 'cat-porcoes',
                name: 'Porções e Espetinhos',
                description: null,
                sort_order: 2,
                products: [
                  {
                    id: 'prod-batata',
                    category_id: 'cat-porcoes',
                    name: 'Porção de Batata c/ Cheddar e Bacon (Grande)',
                    description: 'Porção generosa com cheddar cremoso e bacon crocante.',
                    price: 39.9,
                    image_path: '/catalog/adega-do-jota/batata-cheddar-bacon.jpg',
                    is_available: true,
                    is_featured: true,
                    sort_order: 1,
                    promotion: {
                      promotion_id: 'promo-1',
                      name: 'Oferta do Dia',
                      description: null,
                      discount_type: 'fixed_price',
                      discount_value: 34.9,
                      original_price: 39.9,
                      promotional_price: 34.9,
                      schedule_type: 'always',
                    },
                    option_groups: [],
                  },
                ],
              },
            ],
          }),
        });
      });

      await page.setViewportSize(vp);
      await page.goto('/m/adega-do-jota');

      await expect(page.getByText('Ofertas vigentes agora')).toBeVisible();

      const pageOverflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(pageOverflow.scrollWidth).toBeLessThanOrEqual(pageOverflow.innerWidth);

      const offersBounds = await page.evaluate(() => {
        const section = document.querySelector('#ofertas');
        if (!section) return null;
        const sectionRect = section.getBoundingClientRect();
        const cards = Array.from(section.querySelectorAll('button'));
        return {
          viewportWidth: window.innerWidth,
          sectionRight: sectionRect.right,
          cards: cards.map((card) => {
            const r = card.getBoundingClientRect();
            return { left: r.left, right: r.right };
          }),
        };
      });

      expect(offersBounds).not.toBeNull();
      for (const card of offersBounds!.cards) {
        expect(card.left).toBeGreaterThanOrEqual(0);
        expect(card.right).toBeLessThanOrEqual(offersBounds!.sectionRight + 1);
        expect(card.right).toBeLessThanOrEqual(offersBounds!.viewportWidth);
      }

      // Abrir modal do produto e verificar que nenhum elemento é cortado na borda direita
      await page.getByText('Skol Beats Lata 269ml').click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toBeVisible();

      const closeBtn = dialog.getByRole('button', { name: 'Fechar janela' });
      const enlargeBtn = dialog.getByRole('button', { name: /Ampliar imagem/i });
      const availLabel = dialog.getByText('3 de 4 disponíveis');

      await expect(closeBtn).toBeVisible();
      await expect(enlargeBtn).toBeVisible();
      await expect(availLabel).toBeVisible();

      const modalScrollOverflow = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }));
      expect(modalScrollOverflow.scrollWidth).toBeLessThanOrEqual(modalScrollOverflow.innerWidth);

      for (const locator of [closeBtn, enlargeBtn, availLabel]) {
        const box = await locator.boundingBox();
        expect(box).not.toBeNull();
        expect(box!.x).toBeGreaterThanOrEqual(0);
        expect(box!.x + box!.width).toBeLessThanOrEqual(vp.width + 0.5);
      }
    }
  });
});

