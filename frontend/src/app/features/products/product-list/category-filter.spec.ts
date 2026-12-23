import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CategoryFilter } from './category-filter';
import { ProductCategory } from '../product.models';

describe('CategoryFilter', () => {
  let fixture: ComponentFixture<CategoryFilter>;
  let element: HTMLElement;

  async function render(selected: ProductCategory | null): Promise<void> {
    fixture = TestBed.createComponent(CategoryFilter);
    fixture.componentRef.setInput('selected', selected);
    fixture.componentRef.setInput('counts', { TANK: 2, FIGHTER: 1, BATTLESHIP: 0 });
    element = fixture.nativeElement;
    await fixture.whenStable();
  }

  const button = (label: string) =>
    [...element.querySelectorAll('button')].find((b) => b.textContent?.includes(label))!;

  it('render_showsAllCategoriesWithCountsAndTotal', async () => {
    await render(null);

    expect([...element.querySelectorAll('button')].map((b) => b.textContent?.trim())).toEqual([
      '全部 3',
      '戰車 2',
      '戰鬥機 1',
      '戰艦 0',
    ]);
  });

  it('selectedNull_marksAllAsPressed', async () => {
    await render(null);

    expect(button('全部').getAttribute('aria-pressed')).toBe('true');
    expect(button('戰車').getAttribute('aria-pressed')).toBe('false');
  });

  it('selectedCategory_marksOnlyThatCategoryAsPressed', async () => {
    await render('FIGHTER');

    expect(element.querySelectorAll('[aria-pressed="true"]')).toHaveLength(1);
    expect(button('戰鬥機').getAttribute('aria-pressed')).toBe('true');
  });

  it('clickCategory_emitsCategory', async () => {
    await render(null);
    const emitted: (ProductCategory | null)[] = [];
    fixture.componentInstance.categoryChange.subscribe((value) => emitted.push(value));

    button('戰艦').click();
    button('全部').click();

    expect(emitted).toEqual(['BATTLESHIP', null]);
  });
});
