# Backend: Rake create → Loading Management list row

The **Loading Management** table is backed by `LoadingManagement` records (`POST /rake-management/v1/loading_management/list`), not by `RakeManagement` rows alone. Creating only a rake does not make a line appear on that list until a loading record exists that references the rake FK.

## What the frontend does (Loading → Add Rake modal)

After a successful `POST /rake-management/v1/rake_management`, the app calls:

`POST /rake-management/v1/loading_management`

with a draft payload (same shape as the inline “Add Loading” worksheet):

- `rake` — new rake id from create response (or resolved via list by `rake_number`)
- `placement_time` — from modal placement time, else offer time, else now
- `status` — `10` (in progress), `is_submitted: false`, `is_disabled: false`
- Other operational fields empty / defaults (`operator_ftp`, `tonnage`, `stockpile`, etc.)

Implementation: `src/features/rake/utils/rakeLoadingProvision.js`

If loading create fails with a duplicate/unique error, the frontend assumes a row already exists (e.g. server-side hook) and still refreshes the list.

## Optional server-side equivalent (Django)

To enforce this in the API regardless of client, create the loading row in the rake create view or a `post_save` signal on `RakeManagement`:

```python
# Example: inside RakeManagementCreateApi.perform_create or post_save
from rake_management.models import LoadingManagement, LoadingStatusEnum

def ensure_loading_row_for_rake(rake):
    if LoadingManagement.objects.filter(rake=rake).exists():
        return
    LoadingManagement.objects.create(
        rake=rake,
        placement_time=rake.placement_time or rake.offertime,
        status=LoadingStatusEnum.IN_PROGRESS,  # align with frontend LOADING_STATUS 10
        is_submitted=False,
        is_disabled=False,
        wagon_sick=0,
        overloaded_wagons=0,
        weight_removed="0",
    )
```

Requirements:

1. `POST .../rake_management` response should include `id` (used by the frontend; list fallback uses `rake_number`).
2. `POST .../loading_management` must accept the draft fields above with only `rake` + `placement_time` required.
3. If one loading row per rake is a business rule, add a DB unique constraint on `rake` or handle integrity errors consistently.

## Verify

1. Create rake from Loading Management → Add Rake.
2. `loading_management/list` should return a new row with `rake` = new id and matching `rake_number` / denormalized names from the rake FK.
3. UI table refreshes and filters to the new rake number.