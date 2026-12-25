package com.example.findit.Service;
import java.util.*;
import org.springframework.stereotype.Service;
import com.example.findit.Model.Item;
@Service
public class MatchService {
  public record Match(Item lost, Item found, int score, List<String> reasons) {}

  /** Category 35, colour 20, location 25, shared description words up to 20. */
  public List<Match> matches(List<Item> items) {
    List<Match> out = new ArrayList<>();
    for (Item l : items) for (Item f : items) {
      if (!l.type.equals("LOST") || !f.type.equals("FOUND") || !l.status.equals("OPEN") || !f.status.equals("OPEN")) continue;
      int score = 0;
      List<String> why = new ArrayList<>();
      if (l.category.equalsIgnoreCase(f.category)) { score += 35; why.add("Same category (+35)"); }
      if (l.color.trim().equalsIgnoreCase(f.color.trim())) { score += 20; why.add("Same colour (+20)"); }
      if (l.location.trim().equalsIgnoreCase(f.location.trim())) { score += 25; why.add("Same location (+25)"); }
      Set<String> a = words(l), common = words(f);
      common.retainAll(a);
      if (!common.isEmpty()) {
        int pts = Math.min(20, common.size() * 5);
        score += pts;
        why.add("Shared words: " + String.join(", ", common) + " (+" + pts + ")");
      }
      if (score >= 40) out.add(new Match(l, f, score, why));
    }
    out.sort(Comparator.comparingInt(Match::score).reversed());
    return out;
  }
  private Set<String> words(Item i) {
    Set<String> s = new TreeSet<>();
    for (String w : (i.title + " " + i.description).toLowerCase().split("[^\\p{L}\\p{N}]+"))
      if (w.length() > 3) s.add(w);
    return s;
  }
}
