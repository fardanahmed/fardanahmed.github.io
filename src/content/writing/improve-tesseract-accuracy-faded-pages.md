---
title: Improve Tesseract accuracy on faded pages
description: Tesseract read 8 % of the words on my grey pages. One line of code before it made that 99 %. The usual tips measured, and where the blur stops helping.
date: 2027-01-19
project: tesseract-confidence
---

I made four pages in grey on grey with a bit of grain, like a print that has faded. I can read them without effort. Tesseract got 126 of their 1,600 words right.

Then I put one line of code in front of it, and it got 1,586.

## The line

```python
def gauss(img):
    return cv2.GaussianBlur(img, (5, 5), 0)
```

[fix.py, lines 31 and 32](https://github.com/fardanahmed/tesseract-confidence/blob/69aabfc477f8a1faf928fcdfeec839f6d5590763/faded/fix.py#L31-L32)

It mixes every pixel with its neighbours. The letters get a little softer, and most of the grain is gone.

It was faster too. An untouched page took about a minute and came back with bits of text where the page is empty, 4,192 of them on the four pages. A blurred page took six seconds and left one.

## The usual tips

I collected the tips from [Tesseract's own guide](https://tesseract-ocr.github.io/tessdoc/ImproveQuality.html) and from the answers to [a question about it](https://stackoverflow.com/questions/9480013) that has been opened 297,000 times. I wrote the list down before I saw a result. These are the words read right:

| Before reading | Faded | Phone picture | Clean |
| --- | --- | --- | --- |
| Nothing | 8 % | 98 % | 100 % |
| 1.5 times as big | 4 % | 98 % | 100 % |
| 1.5 times as big, sharpened | 6 % | 98 % | 100 % |
| More contrast | 8 % | 98 % | 100 % |
| Black and white | 1 % | 95 % | 99.6 % |
| Median blur | 93 % | 97 % | 99 % |
| Gaussian blur | 99 % | 99 % | 100 % |
| Bilateral filter | 99 % | 99 % | 100 % |
| Gaussian blur, then black and white | 98 % | 95 % | 99.5 % |

Black and white alone was the worst thing I tried. After the blur it cost one word in a hundred on the faded pages and three on the phone picture. I would leave that step out.

Another common step does nothing at all: dilate, then erode, with a kernel of 1 x 1. A kernel of one pixel leaves every pixel as it was. My script checks on every page that nothing has changed:

```python
def dilate_erode(img):
    one = np.ones((1, 1), np.uint8)
    return cv2.erode(cv2.dilate(img, one), one)
```

[fix.py, lines 43 to 45](https://github.com/fardanahmed/tesseract-confidence/blob/69aabfc477f8a1faf928fcdfeec839f6d5590763/faded/fix.py#L43-L45)

## Why black and white fails

![Three strips with the same three lines of text. At the top grey letters on grainy grey paper, easy to read. In the middle the letters in black among thousands of black specks. At the bottom clean black letters on white.](../../assets/shots/tesseract-blur-first.png)

At the top is the page. In the middle is the same page in black and white. At the bottom it was blurred first and then made black and white.

Black and white needs one cut: darker is ink, lighter is paper. On my pages ink and paper are close together, and the grain is wide enough to reach over the cut. On this page 31 % of the empty paper turned black. With the blur first it is 2 pixels in 100,000.

Tesseract makes a black and white copy of its own, so an untouched page runs into the same trouble. It has a setting that cuts by area instead, and that needs no image code:

```js
await tesseract.setParameters({ thresholding_method: job.sauvola ? '2' : '0' });
```

[read.js, line 29](https://github.com/fardanahmed/tesseract-confidence/blob/69aabfc477f8a1faf928fcdfeec839f6d5590763/faded/read.js#L29)

With 2 the faded pages went from 8 % to 70 %. Better than nothing, and the blur is still ahead.

## Where the blur stops helping

I took one page of 500 words and gave it weaker, stronger and coarser grain:

| Grain | Untouched | Blur 5 | Blur 9 |
| --- | --- | --- | --- |
| 12, one pixel wide | 487 | 500 | 496 |
| 18, one pixel wide | 78 | 498 | 493 |
| 30, one pixel wide | 36 | 394 | 418 |
| 18, two pixels wide | 59 | 174 | 307 |
| 18, three pixels wide | 12 | 46 | 42 |

The first number is the spread of the grain (its standard deviation, out of 255). Ink and paper are 68 apart.

Between 12 and 18 the untouched page falls from 487 words to 78. There is hardly any middle, so a slightly grainier scan can lose you the page.

A blur removes grain that is finer than the blur. When each speck is two pixels wide, a blur of 5 is too small and a wider one does better. With specks of three pixels nothing I tried saved the page.

## Without OpenCV

Pillow does it as well. On the page with grain 18 it got 497 of 500:

```python
"Pillow GaussianBlur(1)": lambda img: np.asarray(Image.fromarray(img).filter(ImageFilter.GaussianBlur(1))),
```

[limits.py, line 18](https://github.com/fardanahmed/tesseract-confidence/blob/69aabfc477f8a1faf928fcdfeec839f6d5590763/faded/limits.py#L18)

## What I would do

- Look at a page at full size. If there are single specks between the letters, blur first.
- Leave the page grey. Tesseract does its own black and white.
- Time it. My grainy pages took ten times as long as the others.
- Count the words before and after on a few pages where you know the text. If the grain is coarse, try a wider blur and count again.

My pages were drawn by a program at 200 dots per inch, and the grain was made by it too, a new value for every pixel. A real scan also has shadows, folds and stains, and I didn't measure those. The [script and all the results](https://github.com/fardanahmed/tesseract-confidence/tree/69aabfc477f8a1faf928fcdfeec839f6d5590763/faded) are there, so you can put your own pages in.
