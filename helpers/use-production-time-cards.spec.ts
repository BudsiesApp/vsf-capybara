import { ref } from 'vue';
import { useProductionTimeCards } from './use-production-time-cards';

jest.mock('src/modules/customization-system', () => ({ PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID: 'standard' }));

describe('production time card projection', () => {
  const values = ref<any[]>([{ id: 'standard', sn: 0 }, { id: 'rush-id', sku: 'rush', sn: 1 }]);
  const prices = ref<any>({ standard: { regular: 0 }, 'rush-id': { regular: 79 } });
  const standard = { id: '', isDomestic: true, text: 'Standard', turnaroundTime: 56, isHolidayOffer: false };
  const holiday = { id: 'rush', isDomestic: true, text: 'Holiday Rush', turnaroundTime: 42, isHolidayOffer: true, slotsLeft: 0 };
  const regular = { id: 'rush', isDomestic: true, text: 'Rush', turnaroundTime: 42, isHolidayOffer: false };
  const international = [
    { id: '', isDomestic: false, text: 'International Standard', turnaroundTime: 56 },
    { id: 'rush', isDomestic: false, text: 'International Rush', turnaroundTime: 42, slotsLeft: 2 }
  ];

  it.each([false, true])('projects distinct cards with shared value and price regardless of row order %s', reverse => {
    const rows = reverse ? [standard, holiday, regular, ...international] : [standard, regular, holiday, ...international];
    const location = ref(true);
    const cards = useProductionTimeCards(values, ref<any[]>(rows), prices, ref(true), location);
    expect(cards.value.map(card => card.data?.optionName)).toEqual(['Standard', 'Holiday Rush', 'Rush']);
    expect(cards.value[1].key).not.toBe(cards.value[2].key);
    expect(cards.value[1].value.id).toBe(cards.value[2].value.id);
    expect(cards.value[1].data?.price).toBe(cards.value[2].data?.price);
    expect(cards.value[1]).toMatchObject({ placeholder: true, data: { isHolidayPeriod: true, slotsLeft: 0 } });
    expect(cards.value[2]).toMatchObject({ placeholder: false, data: { isHolidayPeriod: false, slotsLeft: Infinity } });
  });

  it('orders Standard first and Holiday Rush before regular Rush when all turnaround times tie', () => {
    const rows = [regular, holiday, standard].map(row => ({ ...row, turnaroundTime: 28 }));
    const cards = useProductionTimeCards(values, ref(rows), prices, ref(true), ref(true));
    expect(cards.value.map(card => card.data?.optionName)).toEqual(['Standard', 'Holiday Rush', 'Rush']);
  });

  it('hides pre-cutoff sold-out Holiday rows despite other-location availability', () => {
    const rows = [{ ...standard, isHolidayOffer: true }, holiday, ...international];
    const cards = useProductionTimeCards(values, ref<any[]>(rows), prices, ref(true), ref(true));
    expect(cards.value.map(card => card.data?.optionName)).toEqual(['Standard']);
  });

  it('keeps regular zero capacity as a real card', () => {
    const cards = useProductionTimeCards(values, ref<any[]>([standard, holiday, { ...regular, slotsLeft: 0 }]), prices, ref(true), ref(true));
    expect(cards.value[2]).toMatchObject({ placeholder: false, data: { slotsLeft: 0 } });
  });

});
