import { computed, Ref } from 'vue';
import { PriceHelper } from '@vue-storefront/core/helpers';
import { RushAddon } from 'src/modules/budsies';
import { OptionValue, PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID } from 'src/modules/customization-system';
import { ProductionTimeCardEntry } from '../components/customization-system/types/production-time-card-entry.interface';

export function useProductionTimeCards (
  values: Ref<OptionValue[]>,
  addons: Ref<RushAddon[]>,
  prices: Ref<Record<string, PriceHelper.ProductPrice | undefined>>,
  holiday: Ref<boolean>,
  domestic: Ref<boolean>
) {
  return computed<ProductionTimeCardEntry[]>(() => {
    const rows = holiday.value ? addons.value.filter((addon) => addon.isDomestic === domestic.value) : addons.value;
    const postCutoff = rows.some((addon) => addon.isHolidayOffer === false);
    const entries: ProductionTimeCardEntry[] = [];

    function add (value: OptionValue, addon?: RushAddon) {
      const price = prices.value[value.id];
      const isHoliday = holiday.value && addon?.isHolidayOffer !== false;
      const placeholder = !!addon && isHoliday && addon.slotsLeft === 0 && postCutoff;
      entries.push({
        key: holiday.value ? `${domestic.value}:${value.id}:${isHoliday ? 'holiday' : 'regular'}` : value.id,
        value,
        placeholder,
        data: addon && price ? {
          isInTimeForChristmas: isHoliday && addon.isInTimeForChristmas,
          isHolidayPeriod: isHoliday,
          optionName: holiday.value ? addon.text : value.name || addon.text,
          optionValueSku: value.sku || '',
          price,
          slotsLeft: addon.slotsLeft ?? Infinity,
          turnaroundTime: addon.turnaroundTime
        } : undefined
      });
    }

    if (holiday.value) {
      for (const addon of rows) {
        if (addon.isHolidayOffer !== false && addon.slotsLeft === 0 && !postCutoff) continue;
        const value = values.value.find((value) => addon.id ? value.sku === addon.id : value.id === PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID);
        if (value && prices.value[value.id]) add(value, addon);
      }
    } else {
      for (const value of values.value) {
        const matching = rows.filter((addon) => value.id === PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID ? !addon.id : !!value.sku && addon.id === value.sku);
        add(value, value.id === PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID ? matching[0] : matching[matching.length - 1]);
      }
    }

    return entries.sort((a, b) => {
      const first = a.data?.turnaroundTime;
      const second = b.data?.turnaroundTime;
      if (first !== undefined && second !== undefined && first !== second) return second - first;
      if (first !== undefined && second === undefined) return -1;
      if (first === undefined && second !== undefined) return 1;
      const aIsStandard = a.value.id === PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID;
      const bIsStandard = b.value.id === PRODUCTION_TIME_SELECTOR_STANDARD_OPTION_VALUE_ID;
      if (aIsStandard !== bIsStandard) return aIsStandard ? -1 : 1;
      if (holiday.value && !aIsStandard && a.value.id === b.value.id && a.data?.isHolidayPeriod !== b.data?.isHolidayPeriod) {
        return a.data?.isHolidayPeriod ? -1 : 1;
      }
      return a.value.sn - b.value.sn || a.value.id.localeCompare(b.value.id);
    });
  });
}
