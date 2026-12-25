---
title: Stop people approving their own requests
description: An administrator moved a claim to a colleague, raised it and approved it. The Django rules that let it happen, the ones that stop it, and what they cost.
date: 2026-12-29
project: four-eyes
---

A lot of approval code checks one thing, whether this person may approve. The old version of [Four Eyes](https://fardanahmed.github.io/four-eyes/), my app for expense claims, did the same:

```python
@login_required
@permission_required('accounts.can_approve_expense', raise_exception=True)
def approve_expense(request, expense_id):
```

[accounts/views.py, the old version, lines 5 to 7](https://github.com/fardanahmed/four-eyes/blob/bba5188f4a6027c6f468ef285de00cc41775516f/accounts/views.py#L5-L7)

I ran that version again for this article. I gave somebody with the permission a claim of their own, 5,000 for lunch, and had them approve it. It went through.

The permission did its job. It can't know whose claim it is, though, and an approval depends on that.

## Ask about the claim, not only the role

The rules now sit in one method. It gets the person and the action, and returns the reason why not:

```python
if not user.has_perm(permission):
    return 'You do not have the permission for this.'
if self.staff.user_id == user.pk:
    return 'This is your own expense. Someone else has to decide.'
did = self.events.filter(actor=user).values_list('action', flat=True)
if action == 'reimburse' and 'approve' in did:
    return 'You approved this expense. Someone else has to pay it.'
if action != 'reimburse' and 'submit' in did:
    return 'You entered this expense. Someone else has to decide.'
return ''
```

[accounts/models.py, lines 154 to 163](https://github.com/fardanahmed/four-eyes/blob/df62c379d732cffe24a08120d38e014c8447c94e/accounts/models.py#L154-L163)

The last two rules read the claim's history. Every step is saved with the person who did it, so "you approved this, so you can't pay it" is a lookup and needs no extra column.

A sentence comes back instead of `False` because the page needs it too. The page uses it to decide which buttons to show, and the person sees why a button is missing.

In Django, `has_perm` says yes to a superuser every time. That is why the other checks come after it and never ask about superusers. The boss follows the same rules.

## The way around

The last of those rules came later. Without it, the boss could still get their own claim approved. I replayed it on [the version from that day](https://github.com/fardanahmed/four-eyes/tree/534712a1729f138ad4860c27ac447443d209a9f2):

| Step | What the app did |
| --- | --- |
| The boss sends in a claim of 25 | Waiting |
| The boss approves it | Refused, 403 |
| The boss opens the claim in the Django admin, moves it to a colleague and changes 25 to 2,500 | Saved |
| The boss approves the colleague's claim | Approved |

The claim's history had two lines: the boss sent it in, the boss approved it. It said nothing about a change. Django's own admin log had one entry, "Changed Staff and Amount.", without the old name or the old 25.

The rule compared the right things, and one screen could still change them. So nobody can edit a claim after it was sent in:

```python
def has_change_permission(self, request, obj=None):
    return obj is None and super().has_change_permission(request)
```

[accounts/admin.py, lines 63 and 64](https://github.com/fardanahmed/four-eyes/blob/df62c379d732cffe24a08120d38e014c8447c94e/accounts/admin.py#L63-L64)

A claim with a mistake in it is rejected with a reason and sent in again. That is more work than an edit. It also means that people decide on what was really claimed.

[The same commit](https://github.com/fardanahmed/four-eyes/commit/04c47586510720f48d1a321c63cfe0dd38d137a6) added the "you entered this expense" line from above. An administrator may enter a claim for somebody else, and then somebody else has to decide on it. That line alone would have stopped the third step too.

## Two people at the same moment

Two approvers open the same claim. One approves, the other rejects. Both pages were loaded while the claim was waiting, so both pass the check.

The write settles it, because it only touches a claim that still has the old status:

```python
with transaction.atomic():
    # The filter on status decides who wins when two people press a button at once.
    if not Expenses.objects.filter(pk=self.pk, status=needs).update(status=gives, updated_at=timezone.now()):
        raise StaleExpense('Someone else just decided on this expense.')
    self.events.create(actor=user, action=action, note=note)
```

[accounts/models.py, lines 170 to 174](https://github.com/fardanahmed/four-eyes/blob/df62c379d732cffe24a08120d38e014c8447c94e/accounts/models.py#L170-L174)

The second person is told that somebody was faster. The status and the line in the history are written together or not at all.

I took `status=needs` out to see if a test would notice. One did:

```python
first, second = Expenses.objects.get(pk=self.expense.pk), Expenses.objects.get(pk=self.expense.pk)
first.act(self.approver, 'approve')
with self.assertRaises(StaleExpense):
    second.act(self.both, 'reject', 'Too late')
```

[accounts/tests.py, lines 103 to 106](https://github.com/fardanahmed/four-eyes/blob/df62c379d732cffe24a08120d38e014c8447c94e/accounts/tests.py#L103-L106)

Both objects are loaded before either one acts. That is the same as two open browser tabs, and it needs no threads.

## What it costs

- **You need enough people.** When an approver sends in a claim, a second approver has to decide and somebody else has to pay. A company with one approver can't process that approver's lunch.
- **Two accounts are two people.** An administrator can still make a second account and approve with it. The history shows that account, but the app can't know who is behind it.
- **The database is outside.** Somebody who can write to the database can change anything, the history too.

So these rules stop the easy way and leave a trace of most others. For large sums, somebody still has to read the history.

## If you add this to your own app

- Put the rules in one place, and let the page and the action both ask it.
- Check the person against the record, after the permission.
- List what your rule reads. Then look for every screen that can change it, the admin first.
- Let the write repeat the condition, so a page that is out of date can't win.
- Test the way around as well as the rule.

Four Eyes has [more than 30 tests](https://github.com/fardanahmed/four-eyes), and nobody uses it at work. You can [try to approve your own claim](https://fardanahmed.github.io/four-eyes/) in the browser, with four people to choose from.
