import { CurrencyPipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { MatSelectModule } from '@angular/material/select';
import { MatTabsModule } from '@angular/material/tabs';
import { MatTooltipModule } from '@angular/material/tooltip';
import {
  AvailabilityStatus,
  DietaryLabel,
  MenuCategory,
  MenuItem,
} from '../../core/models/api.models';
import { NotificationService } from '../../core/services/notification.service';
import { MenuCategoryService, MenuItemService } from '../../core/services/rms.services';
import { ConfirmDialogComponent } from '../../shared/components/confirm-dialog.component';
import { DataTableToolbarComponent, SortOption } from '../../shared/components/data-table-toolbar.component';
import { EmptyStateComponent } from '../../shared/components/empty-state.component';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner.component';
import { PageHeaderComponent } from '../../shared/components/page-header.component';
import { StatusBadgeComponent } from '../../shared/components/status-badge.component';
import { CategoryFormDialogComponent } from './category-form-dialog.component';
import { MenuItemDetailDialogComponent } from './menu-item-detail-dialog.component';
import { MenuItemFormDialogComponent } from './menu-item-form-dialog.component';

@Component({
  selector: 'app-menu-page',
  standalone: true,
  imports: [
    CurrencyPipe,
    FormsModule,
    MatTabsModule,
    MatButtonModule,
    MatIconModule,
    MatDialogModule,
    MatFormFieldModule,
    MatSelectModule,
    MatPaginatorModule,
    MatCheckboxModule,
    MatTooltipModule,
    PageHeaderComponent,
    StatusBadgeComponent,
    DataTableToolbarComponent,
    LoadingSpinnerComponent,
    EmptyStateComponent,
  ],
  template: `
    <app-page-header
      title="Menu Management"
      subtitle="Manage menu categories and dishes, dietary tags, pricing, and item availability"
      icon="restaurant_menu"
    >
      <button mat-stroked-button (click)="openCategoryDialog()">
        <mat-icon>create_new_folder</mat-icon>
        Add Category
      </button>
      <button mat-flat-button color="primary" (click)="openItemDialog()">
        <mat-icon>add</mat-icon>
        Add Menu Item
      </button>
    </app-page-header>

    <mat-tab-group class="rms-card" animationDuration="180ms">
      <!-- TAB 1: MENU ITEMS -->
      <mat-tab label="Menu Items ({{ itemTotal() }})">
        <app-data-table-toolbar
          [search]="itemSearch()"
          searchPlaceholder="Search by item name, code, or category..."
          [sort]="itemSort()"
          [sortOptions]="itemSortOptions"
          (searchChange)="onItemSearch($event)"
          (sortChange)="onItemSort($event)"
        >
          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="filter-select">
            <mat-label>Category</mat-label>
            <mat-select [value]="selectedCategoryId()" (selectionChange)="onCategoryFilter($event.value)">
              <mat-option [value]="null">All Categories</mat-option>
              @for (cat of allCategories(); track cat.categoryId) {
                <mat-option [value]="cat.categoryId">
                  {{ cat.categoryName }} {{ cat.active ? '' : '(Inactive)' }}
                </mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="filter-select">
            <mat-label>Dietary</mat-label>
            <mat-select [value]="selectedDietary()" (selectionChange)="onDietaryFilter($event.value)">
              <mat-option [value]="null">All Dietary</mat-option>
              @for (d of dietaryOptions; track d) {
                <mat-option [value]="d">{{ d.replace('_', ' ') }}</mat-option>
              }
            </mat-select>
          </mat-form-field>

          <mat-form-field appearance="outline" subscriptSizing="dynamic" class="filter-select">
            <mat-label>Status</mat-label>
            <mat-select [value]="selectedAvailability()" (selectionChange)="onAvailabilityFilter($event.value)">
              <mat-option [value]="null">All Statuses</mat-option>
              <mat-option value="AVAILABLE">Available</mat-option>
              <mat-option value="UNAVAILABLE">Unavailable</mat-option>
            </mat-select>
          </mat-form-field>

          <mat-checkbox
            [ngModel]="includeInactiveCategories()"
            (ngModelChange)="onToggleInactiveCategories($event)"
          >
            Include inactive categories
          </mat-checkbox>
        </app-data-table-toolbar>

        @if (itemsLoading()) {
          <app-loading-spinner message="Loading menu items..." />
        } @else if (items().length === 0) {
          <app-empty-state
            icon="restaurant_menu"
            title="No menu items match your filters"
            message="Adjust your search criteria or add a new dish to the menu."
          >
            <button mat-flat-button color="primary" (click)="openItemDialog()">Add Menu Item</button>
          </app-empty-state>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Dish Name</th>
                  <th>Category</th>
                  <th>Price</th>
                  <th>Dietary</th>
                  <th>Status</th>
                  <th class="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (item of items(); track item.menuItemId) {
                  <tr>
                    <td class="mono">{{ item.itemCode }}</td>
                    <td class="fw-600">{{ item.itemName }}</td>
                    <td>
                      {{ item.categoryName }}
                      @if (!item.categoryActive) {
                        <span class="inactive-note">(Inactive)</span>
                      }
                    </td>
                    <td class="fw-600">{{ item.price | currency }}</td>
                    <td><app-status-badge [value]="item.dietaryLabel" /></td>
                    <td><app-status-badge [value]="item.availabilityStatus" /></td>
                    <td class="right actions-cell">
                      <button mat-icon-button matTooltip="View details" (click)="viewItemDetail(item)">
                        <mat-icon>visibility</mat-icon>
                      </button>
                      <button mat-icon-button matTooltip="Edit item" (click)="openItemDialog(item)">
                        <mat-icon>edit</mat-icon>
                      </button>
                      <button mat-icon-button color="warn" matTooltip="Delete item" (click)="deleteItem(item)">
                        <mat-icon>delete</mat-icon>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <mat-paginator
            [length]="itemTotal()"
            [pageIndex]="itemPage()"
            [pageSize]="itemSize()"
            [pageSizeOptions]="[5, 10, 20, 50]"
            (page)="onItemPage($event)"
          />
        }
      </mat-tab>

      <!-- TAB 2: CATEGORIES -->
      <mat-tab label="Categories ({{ categoryTotal() }})">
        <app-data-table-toolbar
          [search]="catSearch()"
          searchPlaceholder="Search categories..."
          [sort]="catSort()"
          [sortOptions]="catSortOptions"
          (searchChange)="onCatSearch($event)"
          (sortChange)="onCatSort($event)"
        />

        @if (categoriesLoading()) {
          <app-loading-spinner message="Loading categories..." />
        } @else if (categories().length === 0) {
          <app-empty-state
            icon="category"
            title="No categories found"
            message="Create a menu category to organize dishes."
          >
            <button mat-flat-button color="primary" (click)="openCategoryDialog()">Add Category</button>
          </app-empty-state>
        } @else {
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Category Name</th>
                  <th>Description</th>
                  <th>Items</th>
                  <th>Status</th>
                  <th class="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (cat of categories(); track cat.categoryId) {
                  <tr>
                    <td class="fw-600">{{ cat.categoryName }}</td>
                    <td class="muted-cell">{{ cat.description || '—' }}</td>
                    <td>{{ cat.itemCount }}</td>
                    <td>
                      <app-status-badge [value]="cat.active ? 'ACTIVE' : 'INACTIVE'" />
                    </td>
                    <td class="right actions-cell">
                      <button mat-icon-button matTooltip="Edit category" (click)="openCategoryDialog(cat)">
                        <mat-icon>edit</mat-icon>
                      </button>
                      @if (cat.active) {
                        <button
                          mat-icon-button
                          matTooltip="Deactivate category (hides items from selection)"
                          (click)="toggleCategoryActive(cat)"
                        >
                          <mat-icon>visibility_off</mat-icon>
                        </button>
                      } @else {
                        <button
                          mat-icon-button
                          color="primary"
                          matTooltip="Activate category"
                          (click)="toggleCategoryActive(cat)"
                        >
                          <mat-icon>visibility</mat-icon>
                        </button>
                      }
                      <button
                        mat-icon-button
                        color="warn"
                        matTooltip="Delete category (only if empty)"
                        (click)="deleteCategory(cat)"
                      >
                        <mat-icon>delete</mat-icon>
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
          <mat-paginator
            [length]="categoryTotal()"
            [pageIndex]="catPage()"
            [pageSize]="catSize()"
            [pageSizeOptions]="[5, 10, 20]"
            (page)="onCatPage($event)"
          />
        }
      </mat-tab>
    </mat-tab-group>
  `,
  styles: `
    .filter-select { width: 165px; }
    .table-wrap { overflow-x: auto; }
    .data-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.9rem;
    }
    .data-table th, .data-table td {
      padding: 13px 16px;
      text-align: left;
      border-bottom: 1px solid var(--rms-border);
    }
    .data-table th {
      font-size: 0.78rem;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--rms-muted);
      background: var(--rms-surface-alt);
    }
    .data-table tr:hover td {
      background: var(--rms-surface-alt);
    }
    .right { text-align: right !important; }
    .actions-cell { white-space: nowrap; }
    .fw-600 { font-weight: 600; }
    .mono { font-family: monospace; font-size: 0.84rem; color: var(--rms-muted); }
    .muted-cell { color: var(--rms-muted); max-width: 360px; }
    .inactive-note { font-size: 0.75rem; color: #dc2626; margin-left: 4px; }
  `,
})
export class MenuPageComponent implements OnInit {
  private readonly categoryService = inject(MenuCategoryService);
  private readonly menuItemService = inject(MenuItemService);
  private readonly dialog = inject(MatDialog);
  private readonly notification = inject(NotificationService);

  readonly dietaryOptions: DietaryLabel[] = ['VEG', 'NON_VEG', 'VEGAN', 'GLUTEN_FREE', 'NONE'];

  readonly itemSortOptions: SortOption[] = [
    { label: 'Name (A-Z)', value: 'itemName,asc' },
    { label: 'Name (Z-A)', value: 'itemName,desc' },
    { label: 'Price (Low-High)', value: 'price,asc' },
    { label: 'Price (High-Low)', value: 'price,desc' },
    { label: 'Code (A-Z)', value: 'itemCode,asc' },
  ];

  readonly catSortOptions: SortOption[] = [
    { label: 'Name (A-Z)', value: 'categoryName,asc' },
    { label: 'Name (Z-A)', value: 'categoryName,desc' },
  ];

  // Items state
  readonly items = signal<MenuItem[]>([]);
  readonly itemTotal = signal(0);
  readonly itemPage = signal(0);
  readonly itemSize = signal(10);
  readonly itemSearch = signal('');
  readonly itemSort = signal('itemName,asc');
  readonly selectedCategoryId = signal<number | null>(null);
  readonly selectedDietary = signal<DietaryLabel | null>(null);
  readonly selectedAvailability = signal<AvailabilityStatus | null>(null);
  readonly includeInactiveCategories = signal(false);
  readonly itemsLoading = signal(false);

  // Categories state
  readonly allCategories = signal<MenuCategory[]>([]);
  readonly categories = signal<MenuCategory[]>([]);
  readonly categoryTotal = signal(0);
  readonly catPage = signal(0);
  readonly catSize = signal(10);
  readonly catSearch = signal('');
  readonly catSort = signal('categoryName,asc');
  readonly categoriesLoading = signal(false);

  ngOnInit(): void {
    this.loadAllCategoriesForDropdown();
    this.loadCategories();
    this.loadItems();
  }

  loadAllCategoriesForDropdown(): void {
    this.categoryService.list({ page: 0, size: 100, sort: 'categoryName,asc' }).subscribe({
      next: (res) => this.allCategories.set(res.content),
    });
  }

  loadItems(): void {
    this.itemsLoading.set(true);
    this.menuItemService
      .list({
        q: this.itemSearch(),
        categoryId: this.selectedCategoryId(),
        dietaryLabel: this.selectedDietary(),
        availabilityStatus: this.selectedAvailability(),
        includeInactiveCategories: this.includeInactiveCategories(),
        page: this.itemPage(),
        size: this.itemSize(),
        sort: this.itemSort(),
      })
      .subscribe({
        next: (res) => {
          this.items.set(res.content);
          this.itemTotal.set(res.totalElements);
          this.itemsLoading.set(false);
        },
        error: () => this.itemsLoading.set(false),
      });
  }

  loadCategories(): void {
    this.categoriesLoading.set(true);
    this.categoryService
      .list({
        q: this.catSearch(),
        page: this.catPage(),
        size: this.catSize(),
        sort: this.catSort(),
      })
      .subscribe({
        next: (res) => {
          this.categories.set(res.content);
          this.categoryTotal.set(res.totalElements);
          this.categoriesLoading.set(false);
        },
        error: () => this.categoriesLoading.set(false),
      });
  }

  onItemSearch(q: string): void {
    this.itemSearch.set(q);
    this.itemPage.set(0);
    this.loadItems();
  }

  onItemSort(sort: string): void {
    this.itemSort.set(sort);
    this.loadItems();
  }

  onCategoryFilter(id: number | null): void {
    this.selectedCategoryId.set(id);
    this.itemPage.set(0);
    this.loadItems();
  }

  onDietaryFilter(label: DietaryLabel | null): void {
    this.selectedDietary.set(label);
    this.itemPage.set(0);
    this.loadItems();
  }

  onAvailabilityFilter(status: AvailabilityStatus | null): void {
    this.selectedAvailability.set(status);
    this.itemPage.set(0);
    this.loadItems();
  }

  onToggleInactiveCategories(include: boolean): void {
    this.includeInactiveCategories.set(include);
    this.itemPage.set(0);
    this.loadItems();
  }

  onItemPage(event: PageEvent): void {
    this.itemPage.set(event.pageIndex);
    this.itemSize.set(event.pageSize);
    this.loadItems();
  }

  onCatSearch(q: string): void {
    this.catSearch.set(q);
    this.catPage.set(0);
    this.loadCategories();
  }

  onCatSort(sort: string): void {
    this.catSort.set(sort);
    this.loadCategories();
  }

  onCatPage(event: PageEvent): void {
    this.catPage.set(event.pageIndex);
    this.catSize.set(event.pageSize);
    this.loadCategories();
  }

  openCategoryDialog(category?: MenuCategory): void {
    const ref = this.dialog.open(CategoryFormDialogComponent, {
      data: category ?? null,
    });
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.notification.success(category ? 'Category updated' : 'Category created');
        this.loadCategories();
        this.loadAllCategoriesForDropdown();
        this.loadItems();
      }
    });
  }

  toggleCategoryActive(cat: MenuCategory): void {
    const req$ = cat.active
      ? this.categoryService.deactivate(cat.categoryId)
      : this.categoryService.activate(cat.categoryId);

    req$.subscribe({
      next: () => {
        this.notification.success(
          cat.active
            ? `Category '${cat.categoryName}' deactivated (its items are now hidden from selection)`
            : `Category '${cat.categoryName}' reactivated`
        );
        this.loadCategories();
        this.loadAllCategoriesForDropdown();
        this.loadItems();
      },
    });
  }

  deleteCategory(cat: MenuCategory): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete Menu Category',
        message: `Are you sure you want to delete '${cat.categoryName}'? Categories with existing items cannot be deleted and should be deactivated instead.`,
        confirmLabel: 'Delete',
        tone: 'danger',
      },
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.categoryService.delete(cat.categoryId).subscribe({
        next: () => {
          this.notification.success(`Deleted category '${cat.categoryName}'`);
          this.loadCategories();
          this.loadAllCategoriesForDropdown();
        },
      });
    });
  }

  openItemDialog(item?: MenuItem): void {
    const ref = this.dialog.open(MenuItemFormDialogComponent, {
      data: { item: item ?? null, categories: this.allCategories() },
    });
    ref.afterClosed().subscribe((saved) => {
      if (saved) {
        this.notification.success(item ? 'Menu item updated' : 'Menu item added');
        this.loadItems();
        this.loadCategories();
      }
    });
  }

  viewItemDetail(item: MenuItem): void {
    this.dialog.open(MenuItemDetailDialogComponent, { data: item });
  }

  deleteItem(item: MenuItem): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Delete Menu Item',
        message: `Permanently delete '${item.itemName}' (${item.itemCode}) from the menu?`,
        confirmLabel: 'Delete',
        tone: 'danger',
      },
    });
    ref.afterClosed().subscribe((confirmed) => {
      if (!confirmed) return;
      this.menuItemService.delete(item.menuItemId).subscribe({
        next: () => {
          this.notification.success(`Deleted '${item.itemName}'`);
          this.loadItems();
          this.loadCategories();
        },
      });
    });
  }
}
